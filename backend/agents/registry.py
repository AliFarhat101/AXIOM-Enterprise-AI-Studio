"""
Central registry of all available agents.
Import agents here to keep the router clean.
"""
from backend.agents.knowledge_agent import knowledge_agent
from backend.agents.analyst_agent import analyst_agent
from backend.agents.ops_agent import ops_agent
from backend.agents.exec_briefing_agent import exec_briefing_agent
from backend.agents.base import Agent

AGENTS: dict[str, Agent] = {
    knowledge_agent.id: knowledge_agent,
    analyst_agent.id: analyst_agent,
    ops_agent.id: ops_agent,
    exec_briefing_agent.id: exec_briefing_agent,
}
