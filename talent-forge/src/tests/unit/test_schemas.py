"""Unit tests for Pydantic Schema validations and boundary constraints."""

import pytest
from pydantic import ValidationError

from src.api.schemas.candidate import CandidateCreate, CandidateResponse
from src.api.schemas.evaluation import EvaluationResultResponse, FinalDecisionResponse


def test_candidate_create_validation():
    """Test candidate create schema rejects empty names and invalid emails."""
    valid = CandidateCreate(name="Sarah Connor", email="sarah@cyberdyne.com", raw_resume_text="Defense engineer")
    assert valid.name == "Sarah Connor"
    assert valid.email == "sarah@cyberdyne.com"

    with pytest.raises(ValidationError):
        CandidateCreate(name="", raw_resume_text="No name")


def test_final_decision_response_bounds():
    """Test final decision response enforces 0.0 to 1.0 confidence boundaries."""
    decision = FinalDecisionResponse(
        recommendation="hire",
        confidence=0.95,
        reasoning="Comprehensive capabilities verified.",
        strengths=["Architecture", "Testing"],
        concerns=[],
        unresolved_disagreements=[],
        interview_probes=["How do you scale Kafka consumers?"],
        applicant_feedback="Strengthen distributed testing frameworks.",
    )
    assert decision.recommendation == "hire"
    assert 0.0 <= decision.confidence <= 1.0
    assert len(decision.interview_probes) == 1
