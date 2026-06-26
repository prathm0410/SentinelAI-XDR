"""
Agent status definitions for the SentinelAI XDR multi-agent framework.
"""

from enum import Enum


class AgentStatus(str, Enum):
    """
    Represents the operational state of an agent within its lifecycle.

    Attributes:
        INITIALIZING: Agent is booting up and validating dependencies.
        READY: Agent is initialized and waiting for task assignment.
        RUNNING: Agent is actively executing its core logic.
        WAITING: Agent is paused, waiting for tool execution or external response.
        COMPLETED: Agent successfully completed its task.
        FAILED: Agent encountered a terminal error.
        CANCELLED: Agent execution was aborted by the coordinator.
    """

    INITIALIZING = "INITIALIZING"
    READY = "READY"
    RUNNING = "RUNNING"
    WAITING = "WAITING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"
