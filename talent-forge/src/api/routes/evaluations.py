import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.api.dependencies import get_db, get_settings, rate_limit_llm, verify_api_key
from src.api.schemas.evaluation import (
    AgentEvaluationResponse,
    DebateRoundResponse,
    EvaluationResultResponse,
    FinalDecisionResponse,
)
from src.models.candidate import Candidate
from src.models.debate import DebateRound
from src.models.evaluation import AgentEvaluation
from src.models.final_decision import FinalDecision
from src.services.pipeline import ReviewPipeline

router = APIRouter(
    prefix="/api/evaluations",
    tags=["evaluations"],
    dependencies=[Depends(verify_api_key)],
)


@router.post("/{candidate_id}", response_model=EvaluationResultResponse)
async def evaluate_candidate(
    candidate_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _rate_limit: None = Depends(rate_limit_llm),
):
    result = await db.execute(select(Candidate).where(Candidate.id == candidate_id))
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    settings = get_settings()
    profile = candidate.parsed_profile

    pipeline = ReviewPipeline(settings=settings)
    pipeline_result = await pipeline.run(profile)

    evaluations = pipeline_result['evaluations']
    debate_rounds = pipeline_result['debate_rounds']
    final_decision = pipeline_result['final_decision']

    for reviewer_type, eval_result in evaluations.items():
        db_eval = AgentEvaluation(
            candidate_id=candidate.id,
            reviewer_type=reviewer_type,
            score=eval_result["score"],
            confidence=eval_result["confidence"],
            reasoning=eval_result["reasoning"],
            evidence_quotes=eval_result["evidence_quotes"],
            strengths=eval_result["strengths"],
            concerns=eval_result["concerns"],
        )
        db.add(db_eval)

    for round_data in debate_rounds:
        db_round = DebateRound(
            candidate_id=candidate.id,
            round_number=round_data["round_number"],
            reviewer_type=round_data["reviewer_type"],
            response_text=round_data["response_text"],
            responds_to_agent=round_data.get("responds_to_agent"),
            changed_opinion=round_data.get("changed_opinion", False),
        )
        db.add(db_round)

    db_decision = FinalDecision(
        candidate_id=candidate.id,
        recommendation=final_decision["recommendation"],
        confidence=final_decision["confidence"],
        reasoning=final_decision["reasoning"],
        strengths=final_decision["strengths"],
        concerns=final_decision["concerns"],
        unresolved_disagreements=final_decision["unresolved_disagreements"],
        interview_probes=final_decision.get("interview_probes", []),
        applicant_feedback=final_decision.get("applicant_feedback"),
    )
    db.add(db_decision)

    await db.commit()

    return EvaluationResultResponse(
        candidate_id=candidate.id,
        evaluations={k: AgentEvaluationResponse(**v) for k, v in evaluations.items()},
        debate_rounds=[DebateRoundResponse(**r) for r in debate_rounds],
        final_decision=FinalDecisionResponse(**final_decision),
        job_description=pipeline_result.get("job_description"),
    )


@router.get("/{candidate_id}", response_model=EvaluationResultResponse)
async def get_evaluation(candidate_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Candidate).where(Candidate.id == candidate_id))
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    eval_result = await db.execute(
        select(AgentEvaluation).where(AgentEvaluation.candidate_id == candidate_id)
    )
    evaluations = eval_result.scalars().all()
    if not evaluations:
        raise HTTPException(status_code=404, detail="No evaluations found for this candidate")

    debate_result = await db.execute(
        select(DebateRound)
        .where(DebateRound.candidate_id == candidate_id)
        .order_by(DebateRound.round_number)
    )
    debate_rounds = debate_result.scalars().all()

    decision_result = await db.execute(
        select(FinalDecision).where(FinalDecision.candidate_id == candidate_id)
    )
    final_decision = decision_result.scalar_one_or_none()

    return EvaluationResultResponse(
        candidate_id=candidate.id,
        evaluations={
            e.reviewer_type: AgentEvaluationResponse(
                reviewer_type=e.reviewer_type,
                score=e.score,
                confidence=e.confidence,
                reasoning=e.reasoning,
                evidence_quotes=e.evidence_quotes,
                strengths=e.strengths,
                concerns=e.concerns,
            )
            for e in evaluations
        },
        debate_rounds=[
            DebateRoundResponse(
                round_number=d.round_number,
                reviewer_type=d.reviewer_type,
                response_text=d.response_text,
                responds_to_agent=d.responds_to_agent,
                changed_opinion=d.changed_opinion,
            )
            for d in debate_rounds
        ],
        final_decision=FinalDecisionResponse(
            recommendation=final_decision.recommendation,
            confidence=final_decision.confidence,
            reasoning=final_decision.reasoning,
            strengths=final_decision.strengths,
            concerns=final_decision.concerns,
            unresolved_disagreements=final_decision.unresolved_disagreements,
            interview_probes=getattr(final_decision, "interview_probes", []),
            applicant_feedback=getattr(final_decision, "applicant_feedback", None),
            voice_audio_path=final_decision.voice_audio_path,
        )
        if final_decision
        else None,
    )
