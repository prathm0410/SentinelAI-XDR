"""
Root API router for the SentinelAI XDR backend.

Exposes foundational application state endpoints, including basic metadata,
health checks, and semantic versioning directly at the server root.
"""

from typing import Dict

from fastapi import APIRouter

from backend.app.core.config import settings

router = APIRouter()


@router.get(
    "/",
    response_model=Dict[str, str],
    summary="Application Root",
    description="Returns the root application status and metadata.",
)
async def root_endpoint() -> Dict[str, str]:
    """
    Root endpoint verifying the basic availability of the backend.

    Returns:
        Dict[str, str]: A dictionary containing project name, status, and version.
    """
    return {
        "name": settings.PROJECT_NAME,
        "status": "running",
        "version": settings.VERSION,
    }


@router.get(
    "/health",
    response_model=Dict[str, str],
    summary="Health Check",
    description="Endpoint for load balancers and container orchestrators to verify service health.",
)
async def health_check() -> Dict[str, str]:
    """
    Perform a basic health check of the API.

    Returns:
        Dict[str, str]: Application health status.
    """
    return {"status": "healthy"}


@router.get(
    "/version",
    response_model=Dict[str, str],
    summary="Version Check",
    description="Returns the current deployed version of the API.",
)
async def version_check() -> Dict[str, str]:
    """
    Retrieve the current version from settings.

    Returns:
        Dict[str, str]: The semantic version of the application.
    """
    return {"version": settings.VERSION}
