from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend import models
from backend.agents.registry import AGENTS
from backend.deps import get_current_user, get_db
from backend.limiter import limiter

router = APIRouter(prefix="/api/agents", tags=["agents"])


# ------------------------------------------------------------------ #
# Pydantic schemas
# ------------------------------------------------------------------ #

class AgentInfo(BaseModel):
    id: str
    name: str
    description: str


class InvokeRequest(BaseModel):
    message: str
    language: str = "en"


class MessageOut(BaseModel):
    model_config = {"from_attributes": True}

    id: int
    role: str
    content: str
    structured_output: dict | None
    created_at: datetime


# ------------------------------------------------------------------ #
# Endpoints
# ------------------------------------------------------------------ #

@router.get("", response_model=list[AgentInfo])
def list_agents():
    """Return the catalogue of available agents."""
    return [
        AgentInfo(id=a.id, name=a.name, description=a.description)
        for a in AGENTS.values()
    ]


@router.post("/{agent_id}/invoke", response_model=MessageOut)
@limiter.limit("20/minute")
def invoke_agent(
    request: Request,
    agent_id: str,
    body: InvokeRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    agent = AGENTS.get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail=f"Agent '{agent_id}' not found")

    # Find or create the conversation for this user+agent pair
    conversation = (
        db.query(models.Conversation)
        .filter(
            models.Conversation.owner_id == current_user.id,
            models.Conversation.agent_id == agent_id,
        )
        .first()
    )
    if not conversation:
        conversation = models.Conversation(
            owner_id=current_user.id,
            agent_id=agent_id,
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    # Load prior messages for context
    prior = (
        db.query(models.Message)
        .filter(models.Message.conversation_id == conversation.id)
        .order_by(models.Message.created_at)
        .all()
    )
    history = [{"role": m.role, "content": m.content} for m in prior]

    # Persist user message
    user_msg = models.Message(
        conversation_id=conversation.id,
        role="user",
        content=body.message,
    )
    db.add(user_msg)
    db.commit()

    # Run the agent
    try:
        result = agent.invoke(
            message=body.message,
            user_id=current_user.id,
            db=db,
            history=history,
            language=body.language,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Agent error: {exc}")

    # Persist assistant message
    assistant_msg = models.Message(
        conversation_id=conversation.id,
        role="assistant",
        content=result["content"],
        structured_output=result.get("structured_output"),
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return assistant_msg


@router.get("/{agent_id}/history", response_model=list[MessageOut])
def get_history(
    agent_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if agent_id not in AGENTS:
        raise HTTPException(status_code=404, detail=f"Agent '{agent_id}' not found")

    conversation = (
        db.query(models.Conversation)
        .filter(
            models.Conversation.owner_id == current_user.id,
            models.Conversation.agent_id == agent_id,
        )
        .first()
    )
    if not conversation:
        return []

    return (
        db.query(models.Message)
        .filter(models.Message.conversation_id == conversation.id)
        .order_by(models.Message.created_at)
        .all()
    )
