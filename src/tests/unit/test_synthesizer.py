"""Unit tests for the Decision Synthesizer module."""

import pytest
from unittest.mock import AsyncMock, patch

from src.services.debate.synthesizer import VerdictComposer


@pytest.mark.asyncio
async def test_synthesizer_evidence_weighing():
    """Test synthesizer generates consistent non-averaged evidence weighed decisions."""
    evals = {
        "technical": {
            "score": 0.92,
            "confidence": 0.88,
            "strengths": ["Deep Python async architecture", "Production Docker setups"],
            "concerns": ["Needs more distributed DB experience"],
            "detailed_analysis": "Excellent candidate",
        },
        "hr_culture": {
            "score": 0.85,
            "confidence": 0.90,
            "strengths": ["Clear communicator", "Collaborative mindset"],
            "concerns": [],
            "detailed_analysis": "Great culture fit",
        },
    }

    rounds = [
        {
            "round_number": 1,
            "reviewer_type": "skeptic",
            "response_text": "Challenged candidate on container scalability claims.",
            "target_agent": "technical",
            "changed_opinion": True,
        }
    ]

    profile = {
        "name": "Alex Mercer",
        "skills": ["Python", "FastAPI", "PostgreSQL"],
        "target_job_description": "Senior Software Engineer",
    }

    mock_llm_response = {
        "recommendation": "hire",
        "confidence": 0.88,
        "reasoning": "Candidate demonstrated verified technical capabilities during debate.",
        "strengths": ["Async systems", "Transparent communication"],
        "concerns": ["Verify distributed DB benchmarks on-site"],
        "unresolved_disagreements": [],
        "interview_probes": ["Explain how you handled async deadlock in production."],
        "applicant_feedback": "Focus on distributed system partitioning strategies.",
    }

    synthesizer = VerdictComposer()
    with patch.object(synthesizer.llm_client, "complete", new_callable=AsyncMock) as mock_llm:
        mock_llm.return_value = mock_llm_response
        decision = await synthesizer.synthesize(evaluations=evals, debate_rounds=rounds, profile=profile)

        assert decision["recommendation"] in ["hire", "no_hire", "maybe"]
        assert 0.0 <= decision["confidence"] <= 1.0
        assert len(decision["strengths"]) > 0
        assert len(decision["interview_probes"]) > 0
        assert decision["applicant_feedback"] is not None


@pytest.mark.asyncio
async def test_synthesizer_fallback_resilience():
    """Test synthesizer graceful fallback on LLM failure."""
    evals = {
        "technical": {
            "score": 0.90,
            "confidence": 0.85,
            "strengths": ["FastAPI", "Postgres"],
            "concerns": [],
            "detailed_analysis": "Solid",
        }
    }

    synthesizer = VerdictComposer()
    with patch.object(synthesizer.llm_client, "complete", side_effect=Exception("API Timeout")):
        decision = await synthesizer.synthesize(evaluations=evals, debate_rounds=[], profile={})

        assert decision["recommendation"] in ["hire", "no_hire", "maybe"]
        assert decision["confidence"] > 0.0
        assert len(decision["interview_probes"]) > 0
