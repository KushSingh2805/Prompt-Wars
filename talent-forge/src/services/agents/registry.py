from src.services.agents.base import BaseAgent


class ReviewerRegistry:
    _agents: dict[str, type[BaseAgent]] = {}

    @classmethod
    def register(cls, agent_class: type[BaseAgent]) -> type[BaseAgent]:
        cls._agents[agent_class.reviewer_type] = agent_class
        return agent_class

    @classmethod
    def get_all_agents(cls) -> list[type[BaseAgent]]:
        return list(cls._agents.values())

    @classmethod
    def get_reviewer_types(cls) -> list[str]:
        return list(cls._agents.keys())

    @classmethod
    def list_agents(cls) -> list[str]:
        return list(cls._agents.keys())

    @classmethod
    def clear(cls) -> None:
        """Remove all registered agents. Use in tests for isolation."""
        cls._agents.clear()

    @classmethod
    def register_defaults(cls) -> None:
        """Explicitly register all built-in agents."""
        from src.services.agents.hiring_lead import HiringLeadReviewer
        from src.services.agents.people_reviewer import PeopleReviewer
        from src.services.agents.evidence_reviewer import EvidenceReviewer
        from src.services.agents.engineering_reviewer import EngineeringReviewer

        cls.register(EngineeringReviewer)
        cls.register(PeopleReviewer)
        cls.register(HiringLeadReviewer)
        cls.register(EvidenceReviewer)
