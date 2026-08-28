import json

from src.services.agents.base import BaseAgent
from src.services.agents.registry import ReviewerRegistry
from src.services.llm.prompts import TECHNICAL_AGENT_SYSTEM


@ReviewerRegistry.register
class EngineeringReviewer(BaseAgent):
    reviewer_type = "engineering"
    system_prompt = TECHNICAL_AGENT_SYSTEM
    def _build_user_message(self, profile: dict) -> str:
        return f"Evaluate this candidate's technical abilities:\nName: {profile.get('name', 'Unknown')}\nTitle: {profile.get('title', 'Unknown')}\nSkills: {', '.join(profile.get('skills', []))}\nYears Experience: {profile.get('years_experience', 0)}\nAchievements: {json.dumps(profile.get('achievements', []))}\nClaims: {json.dumps(profile.get('claims', []))}\nProvide your independent technical assessment."
