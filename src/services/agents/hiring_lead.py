import json

from src.services.agents.base import BaseAgent
from src.services.agents.registry import ReviewerRegistry
from src.services.llm.prompts import HIRING_MANAGER_AGENT_SYSTEM


@ReviewerRegistry.register
class HiringLeadReviewer(BaseAgent):
    reviewer_type = "hiring_lead"
    system_prompt = HIRING_MANAGER_AGENT_SYSTEM
    def _build_user_message(self, profile: dict) -> str:
        return f"Should we hire this candidate? Make a practical hiring decision:\nName: {profile.get('name', 'Unknown')}\nTitle: {profile.get('title', 'Unknown')}\nSkills: {', '.join(profile.get('skills', []))}\nYears Experience: {profile.get('years_experience', 0)}\nAchievements: {json.dumps(profile.get('achievements', []))}\nClaims: {json.dumps(profile.get('claims', []))}\nProvide your independent hiring recommendation."
