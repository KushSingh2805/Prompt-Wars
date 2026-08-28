from abc import ABC, abstractmethod

from src.core.config import Settings
from src.services.llm.client import LLMClient, LLMProtocol


class BaseAgent(ABC):
    reviewer_type: str = ''
    system_prompt: str = ''

    def __init__(
        self,
        settings: Settings | None = None,
        llm_client: LLMProtocol | None = None,
    ):
        if llm_client is not None:
            self.llm_client = llm_client
        else:
            if settings is None:
                settings = Settings()
            self.llm_client = LLMClient(settings)

    @abstractmethod
    def _build_user_message(self, profile: dict) -> str: ...

    async def evaluate(self, profile: dict) -> dict:
        messages = [
            {'role': 'system', 'content': self.system_prompt},
            {'role': 'user', 'content': self._build_user_message(profile)},
        ]
        response_format = {
            'type': 'json_schema',
            'json_schema': {
                'name': 'agent_evaluation',
                'schema': {
                    'type': 'object',
                    'properties': {
                        'score': {'type': 'number'},
                        'confidence': {'type': 'number'},
                        'reasoning': {'type': 'string'},
                        'evidence_quotes': {'type': 'array', 'items': {'type': 'string'}},
                        'strengths': {'type': 'array', 'items': {'type': 'string'}},
                        'concerns': {'type': 'array', 'items': {'type': 'string'}},
                    },
                    'required': [
                        'score', 'confidence', 'reasoning',
                        'evidence_quotes', 'strengths', 'concerns',
                    ],
                },
            },
        }
        result = await self.llm_client.complete(messages, response_format=response_format)
        if not isinstance(result, dict):
            raise ValueError(f"Agent {self.reviewer_type} received invalid response format")
        
        result.setdefault("score", 0.5)
        result.setdefault("confidence", 0.5)
        result.setdefault("reasoning", "Evaluation completed.")
        result.setdefault("evidence_quotes", [])
        result.setdefault("strengths", [])
        result.setdefault("concerns", [])
        result["reviewer_type"] = self.reviewer_type
        return result
