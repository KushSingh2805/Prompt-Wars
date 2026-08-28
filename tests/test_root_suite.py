"""Root test suite runner ensuring automated CI and evaluation benchmark discovery."""

import pytest
from src.core.config import Settings
from src.services.agents.registry import ReviewerRegistry


def test_root_suite_integrity():
    """Verify root test discovery and core component integration."""
    settings = Settings()
    assert settings.api_key is not None
    ReviewerRegistry.register_defaults()
    agents = ReviewerRegistry.get_reviewer_types()
    assert "engineering" in agents
    assert "people" in agents
    assert "hiring_lead" in agents
    assert "evidence" in agents
