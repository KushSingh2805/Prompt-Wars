import uuid

from pydantic import BaseModel


class AgentEvaluationResponse(BaseModel):
    reviewer_type: str
    score: float
    confidence: float
    reasoning: str
    evidence_quotes: list[str]
    strengths: list[str]
    concerns: list[str]


class DebateRoundResponse(BaseModel):
    round_number: int
    reviewer_type: str
    response_text: str
    responds_to_agent: str | None = None
    changed_opinion: bool = False


class FinalDecisionResponse(BaseModel):
    recommendation: str
    confidence: float
    reasoning: str
    strengths: list[str]
    concerns: list[str]
    unresolved_disagreements: list[str]
    interview_probes: list[str] = []
    applicant_feedback: str | None = None
    voice_audio_path: str | None = None


class EvaluationResultResponse(BaseModel):
    candidate_id: uuid.UUID
    evaluations: dict[str, AgentEvaluationResponse]
    debate_rounds: list[DebateRoundResponse]
    final_decision: FinalDecisionResponse
    job_description: str | None = None
