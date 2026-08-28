from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from httpx import ASGITransport, AsyncClient

from src.api.dependencies import get_db
from src.main import app


@pytest.fixture
def mock_db_session():
    session = AsyncMock()
    session.execute = AsyncMock()
    session.commit = AsyncMock()
    session.refresh = AsyncMock()
    session.add = MagicMock()
    return session


@pytest.mark.asyncio
class TestHealthCheck:
    async def test_health_check(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}


@pytest.mark.asyncio
class TestCandidateEndpoints:
    @patch("src.api.routes.candidates.ResumeIngestion")
    async def test_create_candidate(self, mock_ingestion_cls, mock_db_session):
        async def override_get_db():
            yield mock_db_session

        app.dependency_overrides[get_db] = override_get_db

        mock_ingestion = MagicMock()
        mock_ingestion.ingest_text = AsyncMock(return_value={"name": "Test", "title": "Dev", "skills": ["Python"]})
        mock_ingestion_cls.return_value = mock_ingestion

        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.post(
                "/api/candidates",
                json={"name": "Test Candidate", "raw_resume_text": "Experienced Python Engineer"},
                headers={"X-API-Key": "change-me-to-a-secret"},
            )

        app.dependency_overrides.clear()
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Test Candidate"
        assert "id" in data
