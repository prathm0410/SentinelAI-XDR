"""
Shared execution context definitions for agents.
"""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class AgentContext(BaseModel):
    """
    Represents the shared environment and state passed between agents during an investigation.

    Attributes:
        investigation_id (str): Unique identifier for the current security incident.
        current_evidence (Dict[str, Any]): Raw data payload currently being analyzed.
        conversation_memory (List[Dict[str, Any]]): Transcript of inter-agent dialogue.
        shared_metadata (Dict[str, Any]): General state variables shared across the swarm.
        temporary_storage (str): Local filesystem path for ephemeral file isolation.
        previous_results (Dict[str, Any]): Output aggregates from prior agent executions.
    """

    investigation_id: str = Field(..., description="Unique investigation identifier.")
    current_evidence: Dict[str, Any] = Field(default_factory=dict, description="Raw data currently under analysis.")
    conversation_memory: List[Dict[str, Any]] = Field(default_factory=list, description="Message history.")
    shared_metadata: Dict[str, Any] = Field(default_factory=dict, description="Global metadata.")
    temporary_storage: Optional[str] = Field(None, description="Path to isolated ephemeral storage.")
    previous_results: Dict[str, Any] = Field(default_factory=dict, description="Aggregated findings from prior agents.")
