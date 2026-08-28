import json

from src.core.config import Settings
from src.services.llm.client import LLMClient, LLMProtocol
from src.services.llm.prompts import DEBATE_RESPONSE_SYSTEM


class PanelDebate:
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
        self.settings = settings

    async def run_debate(self, evaluations: dict[str, dict], profile: dict) -> list[dict]:
        rounds: list[dict] = []
        reviewer_types = list(evaluations.keys())

        # Dynamic Divergence Pairing: Each agent debates the peer with the highest disagreement/score divergence
        for i, reviewer_type in enumerate(reviewer_types):
            current_score = evaluations[reviewer_type].get('score', 0.5)

            # Find peer with greatest absolute difference in score
            best_other = None
            max_diff = -1.0

            for other_agent in reviewer_types:
                if other_agent == reviewer_type:
                    continue
                other_score = evaluations[other_agent].get('score', 0.5)
                diff = abs(current_score - other_score)
                if diff > max_diff:
                    max_diff = diff
                    best_other = other_agent

            if not best_other:
                best_other = reviewer_types[(i + 1) % len(reviewer_types)]

            other_point = evaluations[best_other].get('reasoning', f"Evaluated by {best_other}.")

            response = await self._get_agent_response(
                reviewer_type=reviewer_type,
                other_agent=best_other,
                other_point=other_point,
                profile=profile,
            )
            response['reviewer_type'] = reviewer_type
            response['round_number'] = len(rounds) + 1
            rounds.append(response)

        return rounds

    async def _get_agent_response(
        self,
        reviewer_type: str,
        other_agent: str,
        other_point: str,
        profile: dict,
    ) -> dict:
        system_prompt = (
            DEBATE_RESPONSE_SYSTEM
            .replace("{reviewer_type}", reviewer_type)
            .replace("{other_agent}", other_agent)
            .replace("{other_agent_point}", other_point)
        )
        messages = [
            {'role': 'system', 'content': system_prompt},
            {'role': 'user', 'content': json.dumps(profile)},
        ]
        response_format = {
            'type': 'json_schema',
            'json_schema': {
                'name': 'debate_response',
                'schema': {
                    'type': 'object',
                    'properties': {
                        'response_text': {'type': 'string'},
                        'responds_to_agent': {'type': 'string'},
                        'changed_opinion': {'type': 'boolean'},
                        'new_score': {'type': ['number', 'null']},
                    },
                    'required': ['response_text', 'responds_to_agent', 'changed_opinion'],
                },
            },
        }
        res = await self.llm_client.complete(messages, response_format=response_format)
        if not isinstance(res, dict):
            res = {}
        res.setdefault("response_text", f"Reviewed point from {other_agent}.")
        res.setdefault("responds_to_agent", other_agent)
        res.setdefault("changed_opinion", False)
        res.setdefault("new_score", None)
        return res
