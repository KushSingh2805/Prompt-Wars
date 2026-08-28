import json
import os
import re
from typing import Protocol, runtime_checkable

import litellm
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from src.core.config import Settings
from src.core.exceptions import LLMAPIError


@runtime_checkable
class LLMProtocol(Protocol):
    async def complete(self, messages: list[dict], response_format: dict | None = None) -> dict: ...


def extract_json(content: str) -> dict:
    """Robustly extract and parse JSON from LLM output, handling markdown fences and reasoning traces."""
    if not content or not content.strip():
        raise LLMAPIError("Empty response received from LLM")

    trimmed = content.strip()

    # 1. Direct JSON parse
    try:
        data = json.loads(trimmed)
        if isinstance(data, dict):
            return data
    except json.JSONDecodeError:
        pass

    # 2. Extract from markdown code fences ```json ... ``` or ``` ... ```
    fence_pattern = r"```(?:json)?\s*([\s\S]*?)\s*```"
    matches = re.findall(fence_pattern, trimmed, re.DOTALL)
    for block in matches:
        try:
            data = json.loads(block.strip())
            if isinstance(data, dict):
                return data
        except json.JSONDecodeError:
            continue

    # 3. Find outermost curly braces { ... }
    first_brace = trimmed.find("{")
    last_brace = trimmed.rfind("}")
    if first_brace != -1 and last_brace > first_brace:
        candidate = trimmed[first_brace : last_brace + 1]
        try:
            data = json.loads(candidate)
            if isinstance(data, dict):
                return data
        except json.JSONDecodeError:
            pass

    raise LLMAPIError(f"Failed to parse valid JSON from LLM response: {content[:300]}")


class LLMClient:
    # Free tier fallback models on OpenRouter when primary model experiences upstream rate limiting
    FALLBACK_MODELS = [
        "z-ai/glm-5.2:free",
        "google/gemma-4-31b-it:free",
        "minimax/minimax-m3:free",
        "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    ]

    def __init__(self, settings: Settings):
        self.provider = settings.default_llm_provider
        self.model = settings.default_llm_model
        self.reasoning_enabled = settings.reasoning_enabled
        self.openrouter_api_key = settings.openrouter_api_key

        litellm.telemetry = False
        litellm.suppress_debug_info = True
        if settings.openai_api_key:
            litellm.api_key = settings.openai_api_key
        if settings.anthropic_api_key:
            litellm.anthropic_key = settings.anthropic_api_key
        if settings.openrouter_api_key:
            litellm.api_key = settings.openrouter_api_key
            os.environ["OPENROUTER_API_KEY"] = settings.openrouter_api_key

    def _get_model_string(self) -> str:
        if self.provider == "openrouter":
            if self.model.startswith("openrouter/"):
                return self.model
            return f"openrouter/{self.model}"
        if self.model.startswith(f"{self.provider}/"):
            return self.model
        return f"{self.provider}/{self.model}"

    def _get_model_candidates(self) -> list[str]:
        if self.provider != "openrouter":
            if self.model.startswith(f"{self.provider}/"):
                return [self.model]
            return [f"{self.provider}/{self.model}"]

        primary = self.model if self.model.startswith("openrouter/") else f"openrouter/{self.model}"
        candidates = [primary]
        for fallback in self.FALLBACK_MODELS:
            fb = fallback if fallback.startswith("openrouter/") else f"openrouter/{fallback}"
            if fb not in candidates:
                candidates.append(fb)
        return candidates

    @retry(
        retry=retry_if_exception_type(LLMAPIError),
        stop=stop_after_attempt(5),
        wait=wait_exponential(multiplier=1, min=2, max=10),
        reraise=True,
    )
    async def complete(self, messages: list[dict], response_format: dict | None = None) -> dict:
        candidates = self._get_model_candidates()
        last_error = None

        for model_str in candidates:
            kwargs: dict = {
                "model": model_str,
                "messages": messages,
            }

            if self.provider == "openrouter" and self.openrouter_api_key:
                kwargs["api_key"] = self.openrouter_api_key

            # Reasoning payload for OpenRouter / reasoning models
            if self.reasoning_enabled and self.provider == "openrouter":
                kwargs["extra_body"] = {"reasoning": {"enabled": True}}

            # Response format handling
            if response_format:
                if self.provider == "openrouter":
                    kwargs["response_format"] = {"type": "json_object"}
                else:
                    kwargs["response_format"] = response_format

            try:
                response = await litellm.acompletion(**kwargs)
                content = response.choices[0].message.content
                return extract_json(content)
            except LLMAPIError:
                raise
            except Exception as e:
                last_error = e
                # If rate limited on this candidate, try the next model candidate
                continue

        raise LLMAPIError(f"All model candidates failed for {self.provider}. Last error: {last_error}")
