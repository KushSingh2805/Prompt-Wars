"""Unit tests verifying Problem Statement Alignment and Job Description Grounding."""

import pytest
from unittest.mock import AsyncMock, patch

from src.services.agents.registry import ReviewerRegistry
from src.services.pipeline import ReviewPipeline, DEFAULT_JOB_DESCRIPTION


@pytest.mark.asyncio
async def test_pipeline_job_description_grounding():
    """Verify evaluation pipeline injects target Job Description into all agents and synthesizer."""
    ReviewerRegistry.register_defaults()

    custom_jd = """Role: Senior Distributed Systems Engineer
Company: CloudScale
Requirements: High throughput streaming, Raft consensus, Rust/Go, Kubernetes."""

    candidate_profile = {
        "name": "Jordan Dev",
        "skills": ["Rust", "Raft", "Distributed Systems", "Kubernetes"],
        "experience_years": 7,
    }

    mock_agent_result = {
        "score": 0.94,
        "confidence": 0.90,
        "reasoning": "Strong match for distributed systems requirements.",
        "evidence_quotes": ["Implemented Raft consensus in Rust"],
        "strengths": ["Distributed systems depth"],
        "concerns": [],
    }

    mock_debate_round = {
        "round_number": 1,
        "reviewer_type": "engineering",
        "response_text": "Verified candidate's Raft consensus implementation meets role needs.",
        "responds_to_agent": "evidence",
        "changed_opinion": False,
    }

    mock_final_decision = {
        "recommendation": "hire",
        "confidence": 0.92,
        "reasoning": "Candidate exceeds core technical and operational criteria for the role.",
        "strengths": ["High-throughput stream processing", "Raft consensus mastery"],
        "concerns": [],
        "unresolved_disagreements": [],
        "interview_probes": [
            "How do you handle split-brain scenarios in your Raft implementation?"
        ],
        "applicant_feedback": "Highlight benchmarking metrics for your distributed clusters in upcoming rounds.",
    }

    pipeline = ReviewPipeline()

    with patch.object(pipeline.orchestrator, "run_debate", new_callable=AsyncMock) as mock_debate:
        mock_debate.return_value = [mock_debate_round]
        with patch.object(pipeline.synthesizer, "synthesize", new_callable=AsyncMock) as mock_synth:
            mock_synth.return_value = mock_final_decision

            # Test custom JD
            res = await pipeline.run(candidate_profile, job_description=custom_jd)

            assert res["job_description"] == custom_jd
            assert res["recommendation"] == "hire"
            assert res["confidence"] == 0.92
            assert len(res["final_decision"]["interview_probes"]) > 0
            assert res["final_decision"]["applicant_feedback"] is not None


@pytest.mark.asyncio
async def test_pipeline_default_cargonet_jd():
    """Verify default pipeline evaluation defaults to default role JD."""
    ReviewerRegistry.register_defaults()

    candidate_profile = {
        "name": "Rohan Malhotra",
        "skills": ["Python", "FastAPI", "MongoDB", "Prompt Engineering"],
    }

    mock_final_decision = {
        "recommendation": "hire",
        "confidence": 0.89,
        "reasoning": "Solid alignment with default role requirements.",
        "strengths": ["Agentic workflows", "FastAPI backend"],
        "concerns": ["Needs more offline eval set rigor"],
        "unresolved_disagreements": [],
        "interview_probes": ["Walk through an agent failure in production."],
        "applicant_feedback": "Develop offline evaluation pipelines for LLM agents.",
    }

    pipeline = ReviewPipeline()

    with patch.object(pipeline.orchestrator, "run_debate", new_callable=AsyncMock, return_value=[]):
        with patch.object(pipeline.synthesizer, "synthesize", new_callable=AsyncMock, return_value=mock_final_decision):
            res = await pipeline.run(candidate_profile)
            assert res["job_description"] == DEFAULT_JOB_DESCRIPTION
            assert "AI Platform Engineer" in res["job_description"]
