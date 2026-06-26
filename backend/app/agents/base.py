"""
Base blueprint for all specialized agents in SentinelAI XDR.
"""

import time
from abc import abstractmethod
from typing import Any, Dict

from loguru import logger

from backend.app.agents.context import AgentContext
from backend.app.agents.exceptions import ExecutionException, InitializationException, ValidationException
from backend.app.agents.interfaces import RunnableAgent
from backend.app.agents.result import AgentResult
from backend.app.agents.status import AgentStatus


class BaseAgent(RunnableAgent):
    """
    Abstract base class providing the foundational lifecycle and telemetry
    for all cybersecurity agents.

    Attributes:
        name (str): Unique identifier for the agent class.
        description (str): Human-readable mission of the agent.
        version (str): Semantic version of the agent implementation.
        status (AgentStatus): Current operational state.
        metadata (Dict[str, Any]): Telemetry and configuration state.
        execution_time (float): Total seconds spent in execution.
        logger (logger): Loguru instance pre-configured for this agent.
    """

    name: str = "BaseAgent"
    description: str = "Abstract agent blueprint."
    version: str = "1.0.0"

    def __init__(self) -> None:
        """Instantiates the agent and bootstraps its internal state."""
        self.status: AgentStatus = AgentStatus.INITIALIZING
        self.metadata: Dict[str, Any] = {}
        self.execution_time: float = 0.0
        self.logger = logger.bind(agent_name=self.name, agent_version=self.version)
        self.logger.info("Initializing agent.")
        self.status = AgentStatus.READY

    @abstractmethod
    async def initialize(self, context: AgentContext) -> None:
        """
        Prepares the agent for execution based on the current context.
        Raises:
            InitializationException: If required resources are unavailable.
        """
        raise NotImplementedError

    @abstractmethod
    async def execute(self, context: AgentContext) -> AgentResult:
        """
        The core operational logic of the specialized agent.
        Raises:
            ExecutionException: If a critical failure halts progress.
        """
        raise NotImplementedError

    @abstractmethod
    async def validate(self, result: AgentResult) -> None:
        """
        Ensures the produced result meets strict enterprise quality and security standards.
        Raises:
            ValidationException: If output is malformed or insecure.
        """
        raise NotImplementedError

    @abstractmethod
    async def cleanup(self) -> None:
        """
        Frees resources, closes sockets, and removes temporary files.
        """
        raise NotImplementedError

    async def run(self, context: AgentContext) -> AgentResult:
        """
        Orchestrates the strict sequential lifecycle of the agent.

        Args:
            context (AgentContext): Investigation state.

        Returns:
            AgentResult: Synthesized findings.

        Raises:
            ExecutionException: If the lifecycle halts uncontrollably.
        """
        start_time = time.time()
        self.status = AgentStatus.RUNNING
        self.logger.info(f"Execution started for investigation: {context.investigation_id}")

        try:
            await self.initialize(context)
            result = await self.execute(context)
            await self.validate(result)

            self.status = AgentStatus.COMPLETED
            result.success = True

        except (InitializationException, ValidationException, ExecutionException) as e:
            self.status = AgentStatus.FAILED
            self.logger.error(f"Domain exception during lifecycle: {str(e)}")
            result = AgentResult(
                success=False,
                summary=f"Agent failed: {str(e)}",
                metadata={"error": str(e)},
            )
        except Exception as e:
            self.status = AgentStatus.FAILED
            self.logger.exception(e)
            result = AgentResult(
                success=False,
                summary=str(e),
                metadata={"error": str(e)},
            )
        finally:
            await self.cleanup()
            self.execution_time = time.time() - start_time
            result.execution_time = self.execution_time
            self.metadata["execution_time_seconds"] = self.execution_time
            
            final_log = f"Execution finished in {self.execution_time:.2f}s | Status: {self.status}"
            if self.status == AgentStatus.COMPLETED:
                self.logger.info(final_log)
            else:
                self.logger.error(final_log)

        return result
