from src.core.config import Settings
from src.services.llm.client import LLMClient, LLMProtocol
from src.services.llm.prompts import PROFILE_EXTRACTION_SYSTEM


class ProfileBuilder:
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

    async def build(self, raw_text: str) -> dict:
        if not raw_text or not raw_text.strip():
            raise ValueError('Cannot build profile from empty text')
        messages = [
            {'role': 'system', 'content': PROFILE_EXTRACTION_SYSTEM},
            {'role': 'user', 'content': raw_text},
        ]
        response_format = {
            'type': 'json_schema',
            'json_schema': {
                'name': 'candidate_profile',
                'schema': {
                    'type': 'object',
                    'properties': {
                        'name': {'type': 'string'},
                        'title': {'type': 'string'},
                        'company': {'type': ['string', 'null']},
                        'years_experience': {'type': 'number'},
                        'skills': {'type': 'array', 'items': {'type': 'string'}},
                        'education': {
                            'type': 'array',
                            'items': {
                                'type': 'object',
                                'properties': {
                                    'degree': {'type': 'string'},
                                    'institution': {'type': 'string'},
                                },
                            },
                        },
                        'achievements': {'type': 'array', 'items': {'type': 'string'}},
                        'claims': {'type': 'array', 'items': {'type': 'string'}},
                    },
                    'required': [
                        'name', 'title', 'years_experience', 'skills',
                        'education', 'achievements', 'claims',
                    ],
                },
            },
        }
        res = await self.llm_client.complete(messages, response_format=response_format)
        if not isinstance(res, dict):
            res = {}
        res.setdefault("name", "Unknown Candidate")
        res.setdefault("title", "Candidate")
        res.setdefault("company", None)
        res.setdefault("years_experience", 0)
        res.setdefault("skills", [])
        res.setdefault("education", [])
        res.setdefault("achievements", [])
        res.setdefault("claims", [])
        return res
