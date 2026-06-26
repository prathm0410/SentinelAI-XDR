"""
Agents module initialization.
Automatically registers the base implemented agents into the dynamic registry.
"""

from backend.app.agents.registry import AgentRegistry
from backend.app.agents.email_agent import EmailAgent
from backend.app.agents.log_agent import LogAgent
from backend.app.agents.coordinator import CoordinatorAgent

# Register operational agents upon module load
try:
    AgentRegistry.register(EmailAgent)
    AgentRegistry.register(LogAgent)
    AgentRegistry.register(CoordinatorAgent)
except Exception:
    # Safely ignore duplicate registrations during hot-reloads
    pass
