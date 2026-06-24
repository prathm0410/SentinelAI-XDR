"""
Pytest integration tests for root, health, and version endpoints.
Ensures the core foundational routes resolve correctly and return expected JSON structures.
"""

from fastapi.testclient import TestClient

from backend.app.core.config import settings


def test_root_endpoint(client: TestClient) -> None:
    """
    Test that the root endpoint returns a 200 OK and expected basic metadata.
    """
    response = client.get("/")
    assert response.status_code == 200
    
    data = response.json()
    assert "name" in data
    assert "status" in data
    assert "version" in data
    assert data["name"] == settings.PROJECT_NAME
    assert data["status"] == "running"
    assert data["version"] == settings.VERSION


def test_health_endpoint(client: TestClient) -> None:
    """
    Test that the health endpoint returns a 200 OK and 'healthy' status.
    """
    response = client.get("/health")
    assert response.status_code == 200
    
    data = response.json()
    assert data == {"status": "healthy"}


def test_version_endpoint(client: TestClient) -> None:
    """
    Test that the version endpoint returns a 200 OK and matches the configured version.
    """
    response = client.get("/version")
    assert response.status_code == 200
    
    data = response.json()
    assert "version" in data
    assert data["version"] == settings.VERSION
