import json

from src.services.agents.base import BaseAgent
from src.services.agents.registry import ReviewerRegistry
from src.services.llm.prompts import SKEPTIC_AGENT_SYSTEM


@ReviewerRegistry.register
class EvidenceReviewer(BaseAgent):
    reviewer_type = "evidence"
    system_prompt = SKEPTIC_AGENT_SYSTEM
    def _build_user_message(self, profile: dict) -> str:
        return f"Find contradictions, exaggerations, and red flags in this candidate's profile:\nName: {profile.get('name', 'Unknown')}\nTitle: {profile.get('title', 'Unknown')}\nSkills: {', '.join(profile.get('skills', []))}\nYears Experience: {profile.get('years_experience', 0)}\nAchievements: {json.dumps(profile.get('achievements', []))}\nClaims: {json.dumps(profile.get('claims', []))}\nChallenge every claim. Look for gaps and inconsistencies."
