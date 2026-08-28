"""Unit tests for the Batch Evaluation Processor."""

import pytest
from unittest.mock import AsyncMock, patch

from src.services.batch.processor import BatchProcessor


@pytest.mark.asyncio
async def test_batch_processor_concurrency_and_execution():
    """Test batch processor runs concurrent evaluations and returns collected results."""
    candidates = [
        {"id": "c-1", "name": "Alice Dev", "parsed_profile": {"name": "Alice", "skills": ["Python"]}},
        {"id": "c-2", "name": "Bob Intern", "parsed_profile": {"name": "Bob", "skills": ["Go"]}},
    ]

    mock_res_alice = {
        "evaluations": {"technical": {"score": 0.95, "confidence": 0.9}},
        "debate_rounds": [],
        "final_decision": {"recommendation": "hire", "confidence": 0.92},
    }

    mock_res_bob = {
        "evaluations": {"technical": {"score": 0.60, "confidence": 0.8}},
        "debate_rounds": [],
        "final_decision": {"recommendation": "maybe", "confidence": 0.65},
    }

    processor = BatchProcessor()

    with patch.object(
        processor.pipeline,
        "run",
        side_effect=[mock_res_alice, mock_res_bob],
    ):
        results = await processor.process_batch(candidates)
        assert len(results) == 2
        assert results[0]["candidate_id"] == "c-1"
        assert results[1]["candidate_id"] == "c-2"
