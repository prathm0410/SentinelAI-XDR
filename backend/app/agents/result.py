"""
Standardized response objects for agent execution outputs.
"""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class AgentResult(BaseModel):
    """
    Encapsulates the standard output of any executed agent.

    Attributes:
        success (bool): Indicates if the agent completed its task without terminal failure.
        summary (str): A high-level, human-readable summary of the agent's work.
        confidence (float): The agent's confidence score (0.0 to 1.0) in its findings.
        severity (int): Computed severity of findings (0 to 100).
        findings (List[Dict[str, Any]]): Concrete, structured indicators or anomalies extracted.
        recommendations (List[str]): Suggested next steps or remediation actions.
        evidence (Dict[str, Any]): Data or links justifying the findings.
        metadata (Dict[str, Any]): Telemetry related to the execution.
        execution_time (float): Time taken in seconds.
    """

    success: bool = Field(False, description="Did the agent succeed?")
    summary: str = Field("", description="Human-readable summary.")
    confidence: float = Field(0.0, ge=0.0, le=1.0, description="Confidence score.")
    severity: str = Field("Unknown", description="Severity level (Low, Medium, High, Critical, Unknown).")
    findings: List[str] = Field(default_factory=list, description="Structured anomalies/IoCs.")
    recommendations: List[str] = Field(default_factory=list, description="Remediation actions.")
   # evidence: Dict[str, Any] = Field(default_factory=dict, description="Supporting evidence.")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Execution telemetry.")
    execution_time: float = Field(0.0, description="Time taken to execute in seconds.")
