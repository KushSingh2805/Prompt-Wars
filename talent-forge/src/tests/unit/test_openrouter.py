import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from src.core.config import Settings
from src.core.exceptions import LLMAPIError
from src.services.llm.client import LLMClient, extract_json


class TestOpenRouterClient:
    def test_settings_openrouter_defaults(self):
        settings = Settings(
            openrouter_api_key="sk-or-v1-test",
            default_llm_provider="openrouter",
            default_llm_model="z-ai/glm-5.2:free",
            reasoning_enabled=True,
        )
        client = LLMClient(settings)
        assert client.provider == "openrouter"
        assert client.model == "z-ai/glm-5.2:free"
        assert client._get_model_string() == "openrouter/z-ai/glm-5.2:free"
        assert client.reasoning_enabled is True

    def test_extract_json_direct(self):
        raw = '{"name": "Alice", "score": 0.95}'
        parsed = extract_json(raw)
        assert parsed == {"name": "Alice", "score": 0.95}

    def test_extract_json_markdown_fence(self):
        raw = """Here is the evaluation:
```json
{
  "recommendation": "hire",
  "confidence": 0.9
}
```
Hope this helps!"""
        parsed = extract_json(raw)
        assert parsed["recommendation"] == "hire"
        assert parsed["confidence"] == 0.9

    def test_extract_json_with_reasoning_trace(self):
        raw = """<thought>
The candidate has 5 years of experience in distributed systems.
Score should be high.
</thought>
{"score": 0.88, "confidence": 0.85, "reasoning": "Strong depth in backend architecture."}"""
        parsed = extract_json(raw)
        assert parsed["score"] == 0.88
        assert parsed["confidence"] == 0.85

    def test_extract_json_invalid(self):
        with pytest.raises(LLMAPIError):
            extract_json("Not a json at all")

    @pytest.mark.asyncio
    @patch("litellm.acompletion")
    async def test_complete_passes_reasoning_and_openrouter_payload(self, mock_acompletion):
        mock_response = MagicMock()
        mock_choice = MagicMock()
        mock_choice.message.content = '{"status": "ok", "reasoning_applied": true}'
        mock_response.choices = [mock_choice]
        mock_acompletion.return_value = mock_response

        settings = Settings(
            openrouter_api_key="sk-or-v1-testkey",
            default_llm_provider="openrouter",
            default_llm_model="z-ai/glm-5.2:free",
            reasoning_enabled=True,
        )
        client = LLMClient(settings)
        res = await client.complete([{"role": "user", "content": "How many r's are in strawberry?"}])

        assert res["status"] == "ok"
        mock_acompletion.assert_called_once()
        _, kwargs = mock_acompletion.call_args
        assert kwargs["model"] == "openrouter/z-ai/glm-5.2:free"
        assert kwargs["api_key"] == "sk-or-v1-testkey"
        assert kwargs["extra_body"] == {"reasoning": {"enabled": True}}
