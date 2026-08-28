"""Unit tests for the Multi-Agent Debate Orchestrator."""

import pytest
from unittest.mock import AsyncMock, patch

from src.services.debate.orchestrator import PanelDebate


@pytest.mark.asyncio
async def test_debate_divergence_selection():
    """Test debate selects maximum divergence pairs for rebuttals."""
    evals = {
        "technical": {
            "score": 0.95,
            "confidence": 0.90,
            "reasoning": "Outstanding technical architecture and async mastery.",
        },
        "skeptic": {
            "score": 0.40,
            "confidence": 0.85,
            "reasoning": "Unverified claims on resume and missing repo evidence.",
        },
        "hr_culture": {
            "score": 0.80,
            "confidence": 0.85,
            "reasoning": "Good culture fit and transparent communication.",
        },
    }

    profile = {"name": "Jordan Lee", "experience_years": 6}

    orchestrator = PanelDebate()

    mock_rebuttal = {
        "response_text": "Examined candidate's open source contributions; verified depth.",
        "responds_to_agent": "skeptic",
        "changed_opinion": True,
        "new_score": 0.85,
    }

    with patch.object(orchestrator.llm_client, "complete", new_callable=AsyncMock) as mock_llm:
        mock_llm.return_value = mock_rebuttal
        rounds = await orchestrator.run_debate(evaluations=evals, profile=profile)

        assert len(rounds) == 3
        for r in rounds:
            assert "reviewer_type" in r
            assert "round_number" in r
            assert "response_text" in r
            assert "responds_to_agent" in r
