"""
API v1 Router aggregation.
Gathers all v1 specific endpoints into a single router.
"""

from fastapi import APIRouter

api_router = APIRouter()

# Placeholders for future v1 domain routers
# api_router.include_router(evidence.router, prefix="/evidence", tags=["Evidence"])
# api_router.include_router(investigations.router, prefix="/investigations", tags=["Investigations"])
