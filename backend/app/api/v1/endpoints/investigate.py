"""
Endpoint for handling dynamic investigation requests.
"""

import uuid

from fastapi import APIRouter, HTTPException

from backend.app.schemas.investigation import InvestigationRequest, InvestigationResponse
from backend.app.agents.context import AgentContext
from backend.app.agents.factory import AgentFactory

router = APIRouter()


@router.post(
    "",
    response_model=InvestigationResponse,
    summary="Initiate Investigation",
    description="Submits new evidence to the multi-agent system for automated analysis.",
)
async def investigate_evidence(request: InvestigationRequest) -> InvestigationResponse:
    """
    Accepts an evidence payload, wraps it in a context, and passes it to the Coordinator.

    Args:
        request (InvestigationRequest): The incoming evidence.

    Returns:
        InvestigationResponse: The standardized response output.
    """
    # 1. Initialize Context
    investigation_id = f"INC-{uuid.uuid4().hex[:8].upper()}"
    
    context = AgentContext(
        investigation_id=investigation_id,
        current_evidence={
            "type": request.type,
            "content": request.content
        }
    )

    # 2. Invoke Coordinator Agent
    try:
        coordinator = AgentFactory.create("CoordinatorAgent")
        result = await coordinator.run(context)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Orchestration failed: {str(e)}")

    # 3. Handle Unsupported Routes
    if not result.success:
        raise HTTPException(status_code=400, detail=result.summary)

    # 4. Map AgentResult to InvestigationResponse
    agent_used = result.metadata.get("agent_used", "UnknownAgent")
    
    return InvestigationResponse(
        agent=agent_used,
        status="success" if result.success else "failed",
        summary=result.summary,
        confidence=result.confidence,
        severity=result.severity,
        findings=[str(f) for f in result.findings]
    )
