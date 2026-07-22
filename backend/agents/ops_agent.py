from __future__ import annotations

import json
import logging
from typing import Literal

from pydantic import BaseModel, ValidationError
from sqlalchemy.orm import Session

from backend.agents.base import Agent
from backend.llm.client import chat
from backend.rag.retrieve import retrieve_relevant_chunks
from backend.services.jira import JiraError, create_issue

logger = logging.getLogger(__name__)


# ------------------------------------------------------------------ #
# Structured output schemas
# ------------------------------------------------------------------ #

class EmailOutput(BaseModel):
    type: Literal["email"]
    subject: str
    body: str


class TicketOutput(BaseModel):
    type: Literal["ticket"]
    title: str
    description: str
    priority: Literal["low", "medium", "high", "critical"]
    assignee_suggestion: str = ""
    labels: list[str] = []
    # Populated after a successful Jira API call — not set by the LLM
    jira_key: str = ""
    jira_url: str = ""


class TaskListOutput(BaseModel):
    type: Literal["task_list"]
    title: str
    tasks: list[str]


class SummaryOutput(BaseModel):
    type: Literal["summary"]
    title: str
    content: str


_TYPE_MAP: dict[str, type[BaseModel]] = {
    "email": EmailOutput,
    "ticket": TicketOutput,
    "task_list": TaskListOutput,
    "summary": SummaryOutput,
}

# ------------------------------------------------------------------ #

_SYSTEM_PROMPT = """\
You are an Ops & Productivity assistant. You help users draft professional documents based on their requests and the provided document context.

DOCUMENT CONTEXT:
{context}

You MUST respond with a single valid JSON object — no markdown, no commentary, no text outside the JSON.
Choose the most appropriate output type:

Email:
{"type": "email", "subject": "...", "body": "..."}

Jira ticket:
{"type": "ticket", "title": "...", "description": "...", "priority": "low|medium|high|critical", "assignee_suggestion": "...", "labels": ["label-one", "label-two"]}

Task list:
{"type": "task_list", "title": "...", "tasks": ["step 1", "step 2", ...]}

Meeting/incident summary:
{"type": "summary", "title": "...", "content": "..."}

Rules:
- Pick the type that best matches what the user is asking for.
- For tickets, include 1–3 short, lowercase, hyphenated labels that categorise the work (e.g. "backend", "bug", "high-priority").  Labels must contain no spaces.
- Output ONLY the JSON object.
"""


class OpsAgent(Agent):
    id = "ops"
    name = "Ops & Productivity"
    description = "Drafts emails, Jira tickets, task lists, and summaries. Creates real Jira issues when a ticket is requested."
    uses_retrieval = True
    retrieval_top_k = 5
    response_json = True
    system_prompt = _SYSTEM_PROMPT

    def invoke(
        self,
        message: str,
        user_id: int,
        db: Session,
        history: list[dict],
        language: str = "en",
    ) -> dict:
        context_chunks = retrieve_relevant_chunks(message, user_id, db, top_k=self.retrieval_top_k)
        system = self._build_system_prompt(context_chunks)

        raw = chat(
            system_prompt=system,
            history=history,
            user_message=message,
            language=language,
            response_json=True,
        )

        # ── Parse & validate LLM output ───────────────────────────────────
        try:
            data = json.loads(raw)
            output_type = data.get("type", "")
            schema = _TYPE_MAP.get(output_type)
            if schema:
                validated = schema.model_validate(data)
                structured = validated.model_dump()
            else:
                structured = data  # unknown type — pass through
        except (json.JSONDecodeError, ValidationError):
            structured = {"type": "summary", "title": "Response", "content": raw}

        # ── Create a real Jira issue when the agent produced a ticket ─────
        if structured.get("type") == "ticket":
            try:
                result = create_issue(
                    summary=structured["title"],
                    description=structured["description"],
                    issue_type="Task",
                    priority=structured.get("priority"),
                    labels=structured.get("labels") or [],
                )
                structured["jira_key"] = result["key"]
                structured["jira_url"] = result["url"]
            except JiraError as exc:
                # Non-fatal: the ticket card still renders, just without Jira metadata
                logger.warning("Jira issue creation failed: %s", exc)
                structured["jira_error"] = str(exc)

        return {"content": raw, "structured_output": structured}


ops_agent = OpsAgent()
