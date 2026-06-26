"""
Pydantic schemas for the investigation endpoints.
"""

from typing import Any, Dict, List
from pydantic import BaseModel, Field


class InvestigationRequest(BaseModel):
    """
    Incoming request to initiate an investigation.
    """
    type: str = Field(..., description="The type of evidence being submitted (e.g., 'email', 'log').")
    content: str = Field(..., description="The raw evidence content.")


class InvestigationResponse(BaseModel):
    """
    Structured response returned after an investigation concludes.
    """
    agent: str = Field(..., description="The name of the agent that performed the analysis.")
    status: str = Field(..., description="The status of the investigation (e.g., 'success').")
    summary: str = Field(..., description="Human-readable summary of the findings.")
    confidence: float = Field(..., description="Confidence score from 0.0 to 1.0.")
    severity: str = Field(..., description="Calculated severity level.")
    findings: List[str] = Field(default_factory=list, description="Extracted anomalies or findings.")
