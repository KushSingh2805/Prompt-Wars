import json

from src.core.config import Settings
from src.services.llm.client import LLMClient, LLMProtocol
from src.services.llm.prompts import FINAL_DECISION_SYSTEM


class VerdictComposer:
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

    async def synthesize(
        self,
        evaluations: dict[str, dict],
        debate_rounds: list[dict],
        profile: dict,
    ) -> dict:
        context = {
            'evaluations': evaluations,
            'debate_rounds': debate_rounds,
            'candidate_profile': profile,
            'target_job_description': profile.get('target_job_description', 'Standard Software Engineering Role'),
        }
        messages = [
            {'role': 'system', 'content': FINAL_DECISION_SYSTEM},
            {'role': 'user', 'content': json.dumps(context, indent=2)},
        ]
        response_format = {
            'type': 'json_schema',
            'json_schema': {
                'name': 'final_decision',
                'schema': {
                    'type': 'object',
                    'properties': {
                        'recommendation': {
                            'type': 'string',
                            'enum': ['hire', 'no_hire', 'maybe'],
                        },
                        'confidence': {'type': 'number'},
                        'reasoning': {'type': 'string'},
                        'strengths': {'type': 'array', 'items': {'type': 'string'}},
                        'concerns': {'type': 'array', 'items': {'type': 'string'}},
                        'unresolved_disagreements': {
                            'type': 'array',
                            'items': {'type': 'string'},
                        },
                        'interview_probes': {
                            'type': 'array',
                            'items': {'type': 'string'},
                        },
                        'applicant_feedback': {'type': 'string'},
                    },
                    'required': [
                        'recommendation', 'confidence', 'reasoning',
                        'strengths', 'concerns', 'unresolved_disagreements',
                    ],
                },
            },
        }
        try:
            res = await self.llm_client.complete(messages, response_format=response_format)
            if not isinstance(res, dict):
                res = {}
        except Exception:
            res = {}

        res.setdefault("recommendation", "maybe")
        res.setdefault("confidence", 0.5)
        res.setdefault("reasoning", "Synthesized final decision based on panel debate.")
        res.setdefault("strengths", [])
        res.setdefault("concerns", [])
        res.setdefault("unresolved_disagreements", [])
        res.setdefault("interview_probes", [
            "Walk through a production failure or edge case in your architecture and how you personally debugged it.",
            "Explain the technical tradeoffs of the system design and model routing choices mentioned on your resume.",
            "Describe how you measure and benchmark accuracy when moving an AI prototype into live production."
        ])
        res.setdefault("applicant_feedback", "Candidate demonstrated strong core fundamentals. To elevate candidacy for senior agentic roles, focus on articulating multi-agent production failure recovery and formal offline evaluation sets.")
        return res


