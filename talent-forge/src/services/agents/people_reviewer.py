import json

from src.services.agents.base import BaseAgent
from src.services.agents.registry import ReviewerRegistry
from src.services.llm.prompts import HR_CULTURE_AGENT_SYSTEM


@ReviewerRegistry.register
class PeopleReviewer(BaseAgent):
    reviewer_type = "people"
    system_prompt = HR_CULTURE_AGENT_SYSTEM
    def _build_user_message(self, profile: dict) -> str:
        return f"Evaluate this candidate's communication, teamwork, and cultural fit:\nName: {profile.get('name', 'Unknown')}\nTitle: {profile.get('title', 'Unknown')}\nCompany: {profile.get('company', 'Unknown')}\nAchievements: {json.dumps(profile.get('achievements', []))}\nClaims: {json.dumps(profile.get('claims', []))}\nEducation: {json.dumps(profile.get('education', []))}\nProvide your independent HR/culture assessment."
