"""
API v1 Router aggregation.
Gathers all v1 specific endpoints into a single router.
"""

from fastapi import APIRouter

from backend.app.api.v1.endpoints import investigate

api_router = APIRouter()

# Register core domain routers
api_router.include_router(investigate.router, prefix="/investigate", tags=["Investigations"])

# Placeholders for future v1 domain routers
# api_router.include_router(evidence.router, prefix="/evidence", tags=["Evidence"])
