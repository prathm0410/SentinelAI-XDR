"""
Pytest integration tests for the enterprise Agent Framework.
"""

import pytest

from backend.app.agents.base import BaseAgent
from backend.app.agents.context import AgentContext
from backend.app.agents.coordinator import Coordinator
from backend.app.agents.exceptions import InitializationException
from backend.app.agents.factory import AgentFactory
from backend.app.agents.registry import AgentRegistry
from backend.app.agents.result import AgentResult
from backend.app.agents.status import AgentStatus


class DummyAgent(BaseAgent):
    """A concrete implementation of BaseAgent for testing."""
    name = "DummyAgent"
    
    async def initialize(self, context: AgentContext) -> None:
        pass
        
    async def execute(self, context: AgentContext) -> AgentResult:
        return AgentResult(success=True, summary="Dummy executed", confidence=0.9)
        
    async def validate(self, result: AgentResult) -> None:
        if not result.success:
            raise ValueError("Validation failed.")
            
    async def cleanup(self) -> None:
        pass


@pytest.fixture(autouse=True)
def clean_registry():
    """Ensure the registry is pristine before each test."""
    AgentRegistry._registry.clear()


@pytest.fixture
def mock_context() -> AgentContext:
    """Provides a valid AgentContext for testing lifecycle methods."""
    return AgentContext(
        investigation_id="TEST-INC-001",
        current_evidence={"type": "test_payload"}
    )


@pytest.mark.asyncio
async def test_base_agent_lifecycle(mock_context: AgentContext):
    """Test that a concrete agent successfully routes through the base lifecycle."""
    agent = DummyAgent()
    assert agent.status == AgentStatus.READY
    
    result = await agent.run(mock_context)
    
    assert agent.status == AgentStatus.COMPLETED
    assert result.success is True
    assert result.summary == "Dummy executed"
    assert agent.execution_time > 0
    assert result.execution_time > 0


def test_agent_registry():
    """Test dynamic registration and retrieval of agents."""
    AgentRegistry.register(DummyAgent)
    
    # Check listing
    agents = AgentRegistry.list_agents()
    assert "DummyAgent" in agents
    
    # Check retrieval
    retrieved_class = AgentRegistry.get("DummyAgent")
    assert retrieved_class == DummyAgent
    
    # Test duplicate registration rejection
    with pytest.raises(InitializationException):
        AgentRegistry.register(DummyAgent)
        
    # Check unregistration
    AgentRegistry.unregister("DummyAgent")
    assert "DummyAgent" not in AgentRegistry.list_agents()


def test_agent_factory():
    """Test the factory correctly instantiates registered agents."""
    AgentRegistry.register(DummyAgent)
    
    agent = AgentFactory.create("DummyAgent", dependencies={"api_key": "12345"})
    
    assert isinstance(agent, DummyAgent)
    assert getattr(agent, "api_key") == "12345"
    
    # Test unknown agent exception
    with pytest.raises(InitializationException):
        AgentFactory.create("UnknownAgent")


@pytest.mark.asyncio
async def test_coordinator_placeholder(mock_context: AgentContext):
    """Test the Coordinator agent placeholder executes cleanly."""
    coordinator = Coordinator()
    
    result = await coordinator.run(mock_context)
    
    assert coordinator.status == AgentStatus.COMPLETED
    assert result.success is True
    assert "Orchestration complete" in result.summary
