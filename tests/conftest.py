import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

@pytest.fixture(scope="module")
def client():
    """
    Test client fixture for the FastAPI application.
    """
    with TestClient(app) as c:
        yield c
