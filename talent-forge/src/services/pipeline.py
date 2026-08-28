from src.core.config import Settings
from src.services.agents.registry import ReviewerRegistry
from src.services.debate.orchestrator import PanelDebate
from src.services.debate.synthesizer import VerdictComposer
from src.services.llm.client import LLMClient, LLMProtocol

DEFAULT_JOB_DESCRIPTION = """Role: AI Platform Engineer
Organization: Example Systems
Requirements:
• Build reliable Python services and production APIs.
• Design practical retrieval-augmented and multi-agent workflows.
• Demonstrate ownership of testing, observability, and incident response.
• Work effectively across backend and frontend interfaces.
• Explain engineering decisions with measurable evidence."""


class ReviewPipeline:
    """Single module owning the evaluate -> debate -> synthesize pipeline.

    Supports grounding evaluations against a target Job Description
    and generating dual recruiter & applicant perspectives.
    """

    def __init__(
        self,
        settings: Settings | None = None,
        llm_client: LLMProtocol | None = None,
    ):
        if settings is None:
            settings = Settings()
        self.settings = settings

        if llm_client is None:
            llm_client = LLMClient(settings)
        self.llm_client = llm_client

        self.orchestrator = PanelDebate(
            settings=settings, llm_client=self.llm_client
        )
        self.synthesizer = VerdictComposer(
            settings=settings, llm_client=self.llm_client
        )

    async def run(self, profile: dict, job_description: str | None = None) -> dict:
        """Run the full evaluation pipeline on a candidate profile grounded in the target JD."""
        jd = job_description or profile.get("job_description") or DEFAULT_JOB_DESCRIPTION
        profile_with_jd = {**profile, "target_job_description": jd}

        evaluations = {}
        for agent_cls in ReviewerRegistry.get_all_agents():
            agent = agent_cls(
                settings=self.settings, llm_client=self.llm_client
            )
            result = await agent.evaluate(profile_with_jd)
            evaluations[agent.reviewer_type] = result

        debate_rounds = await self.orchestrator.run_debate(evaluations, profile_with_jd)
        final_decision = await self.synthesizer.synthesize(
            evaluations, debate_rounds, profile_with_jd
        )

        return {
            'evaluations': evaluations,
            'debate_rounds': debate_rounds,
            'final_decision': final_decision,
            'recommendation': final_decision['recommendation'],
            'confidence': final_decision['confidence'],
            'job_description': jd,
        }
