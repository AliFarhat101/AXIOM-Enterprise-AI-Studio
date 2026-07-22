from __future__ import annotations

import json
from typing import List

from pydantic import BaseModel, ValidationError
from sqlalchemy.orm import Session

from backend.agents.base import Agent
from backend.llm.client import chat
from backend.rag.retrieve import retrieve_relevant_chunks


# ------------------------------------------------------------------ #
# Structured output schema
# ------------------------------------------------------------------ #

class ExecBriefingOutput(BaseModel):
    headline: str
    key_points: List[str]
    risks: List[str]
    recommended_actions: List[str]


# ------------------------------------------------------------------ #

_SYSTEM_PROMPT = """\
You are an Executive Briefing assistant. You synthesize information from multiple documents into a concise, strategic executive summary.

DOCUMENT CONTEXT (broad cross-document sample):
{context}

You MUST respond with a single valid JSON object — no markdown, no commentary, no text outside the JSON.
Use this exact structure:

{
  "headline": "One sentence capturing the most important overall finding.",
  "key_points": ["...", "...", "..."],
  "risks": ["...", "...", "..."],
  "recommended_actions": ["...", "...", "..."]
}

Rules:
- headline: one crisp sentence, maximum 20 words.
- key_points: 3–6 bullet points; include specific data/numbers where available.
- risks: 2–4 identified risks or concerns.
- recommended_actions: 2–4 concrete next steps.
- Output ONLY the JSON object.
"""


class ExecBriefingAgent(Agent):
    id = "exec_briefing"
    name = "Executive Briefing"
    description = "Synthesizes information across all your documents into a structured executive summary with key points, risks, and recommended actions."
    uses_retrieval = True
    retrieval_top_k = 15  # Pull broader context across documents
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
        context_chunks = retrieve_relevant_chunks(
            message, user_id, db, top_k=self.retrieval_top_k
        )
        system = self._build_system_prompt(context_chunks)

        raw = chat(
            system_prompt=system,
            history=history,
            user_message=message,
            language=language,
            response_json=True,
        )

        try:
            data = json.loads(raw)
            validated = ExecBriefingOutput.model_validate(data)
            structured = validated.model_dump()
        except (json.JSONDecodeError, ValidationError):
            structured = {
                "headline": "Summary could not be structured.",
                "key_points": [raw],
                "risks": [],
                "recommended_actions": [],
            }

        return {"content": raw, "structured_output": structured}


exec_briefing_agent = ExecBriefingAgent()
