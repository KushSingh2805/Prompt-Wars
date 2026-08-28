from src.services.agents.hiring_lead import HiringLeadReviewer
from src.services.agents.people_reviewer import PeopleReviewer
from src.services.agents.registry import ReviewerRegistry
from src.services.agents.evidence_reviewer import EvidenceReviewer
from src.services.agents.engineering_reviewer import EngineeringReviewer


class TestReviewerRegistry:
    def test_register_agents(self):
        agents = ReviewerRegistry.get_all_agents()
        reviewer_types = ReviewerRegistry.get_reviewer_types()
        assert EngineeringReviewer in agents
        assert PeopleReviewer in agents
        assert HiringLeadReviewer in agents
        assert EvidenceReviewer in agents
        assert "engineering" in reviewer_types
        assert "people" in reviewer_types
        assert "hiring_lead" in reviewer_types
        assert "evidence" in reviewer_types


class TestEngineeringReviewer:
    def test_reviewer_type(self):
        agent = EngineeringReviewer()
        assert agent.reviewer_type == "engineering"

    def test_build_user_message(self):
        agent = EngineeringReviewer()
        profile = {
            "name": "John",
            "title": "Engineer",
            "skills": ["Python", "Go"],
            "years_experience": 5,
            "achievements": ["Built system X"],
            "claims": ["Expert in distributed systems"],
        }
        msg = agent._build_user_message(profile)
        assert "John" in msg
        assert "Python" in msg
        assert "Go" in msg


class TestPeopleReviewer:
    def test_reviewer_type(self):
        agent = PeopleReviewer()
        assert agent.reviewer_type == "people"

    def test_build_user_message(self):
        agent = PeopleReviewer()
        profile = {
            "name": "Jane",
            "title": "PM",
            "company": "Acme",
            "achievements": ["Led team"],
            "claims": ["Great communicator"],
            "education": [{"degree": "MBA", "institution": "MIT"}],
        }
        msg = agent._build_user_message(profile)
        assert "Jane" in msg
        assert "Acme" in msg


class TestHiringLeadReviewer:
    def test_reviewer_type(self):
        agent = HiringLeadReviewer()
        assert agent.reviewer_type == "hiring_lead"


class TestEvidenceReviewer:
    def test_reviewer_type(self):
        agent = EvidenceReviewer()
        assert agent.reviewer_type == "evidence"
