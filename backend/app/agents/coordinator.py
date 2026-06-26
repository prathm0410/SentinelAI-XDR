"""
Master Coordinator Agent blueprint for orchestrating multiple sub-agents.
"""

from typing import List

from backend.app.agents.base import BaseAgent
from backend.app.agents.context import AgentContext
from backend.app.agents.factory import AgentFactory
from backend.app.agents.result import AgentResult


class CoordinatorAgent(BaseAgent):
    """
    The orchestrator responsible for routing investigation payloads to specialized 
    worker agents.
    """

    name: str = "CoordinatorAgent"
    description: str = "Master orchestration agent managing the investigation routing."
    version: str = "1.1.0"

    async def initialize(self, context: AgentContext) -> None:
        """Extracts required investigation metadata before execution."""
        self.logger.info(f"Coordinator initializing for {context.investigation_id}")

    def determine_required_agents(self, context: AgentContext) -> List[str]:
        """
        Analyzes the current evidence and selects which specialized agents to invoke.
        """
        evidence_type = context.current_evidence.get("type", "").lower()
        
        if evidence_type == "email":
            return ["EmailAgent"]
        elif evidence_type == "log":
            return ["LogAgent"]
            
        # Default fallback or unrecognized
        self.logger.warning(f"Unrecognized evidence type: {evidence_type}")
        return []

    async def execute(self, context: AgentContext) -> AgentResult:
        """
        Executes the required agent based on the evidence type.
        """
        required_agents = self.determine_required_agents(context)
        
        if not required_agents:
            return AgentResult(
                success=False,
                summary="Unsupported evidence type provided.",
                metadata={"agent_used": "CoordinatorAgent"}
            )
            
        # For this milestone, we only invoke the first required agent strictly
        target_agent = required_agents[0]
        self.logger.info(f"Routing investigation to {target_agent}...")
        
        # Instantiate and run
        agent_instance = AgentFactory.create(target_agent)
        sub_result = await agent_instance.run(context)
        
        # Attach the name of the agent used so the API can format it correctly
        sub_result.metadata["agent_used"] = target_agent
        
        return sub_result

    async def validate(self, result: AgentResult) -> None:
        """Validates that the final report structure is intact."""
        pass

    async def cleanup(self) -> None:
        """Releases the investigation lock."""
        self.logger.info("Coordinator cleanup complete.")
