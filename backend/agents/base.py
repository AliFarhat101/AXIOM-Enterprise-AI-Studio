"""
Base Agent class shared by all specialized agents.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from backend.llm.client import chat
from backend.rag.retrieve import retrieve_relevant_chunks


class Agent:
    """
    Base class for all Axiom agents.

    Subclasses set class-level attributes; override `invoke` only if the
    default retrieval + LLM call pattern is insufficient.
    """

    id: str = ""
    name: str = ""
    description: str = ""
    uses_retrieval: bool = True
    retrieval_top_k: int = 5
    response_json: bool = False

    # Template — may include {context} and/or {language} placeholders
    system_prompt: str = ""

    # ------------------------------------------------------------------ #

    def _build_system_prompt(self, context_chunks: list[dict]) -> str:
        if not context_chunks:
            context_str = "(No relevant document context found.)"
        else:
            context_str = "\n\n---\n\n".join(
                f"[Chunk {c['chunk_index']} from document {c['document_id']}]\n{c['content']}"
                for c in context_chunks
            )
        return self.system_prompt.replace("{context}", context_str)

    def invoke(
        self,
        message: str,
        user_id: int,
        db: Session,
        history: list[dict],
        language: str = "en",
    ) -> dict:
        """
        Run the agent and return {"content": str, "structured_output": dict|None}.
        """
        context_chunks: list[dict] = []
        if self.uses_retrieval:
            context_chunks = retrieve_relevant_chunks(
                message, user_id, db, top_k=self.retrieval_top_k
            )

        system = self._build_system_prompt(context_chunks)
        raw = chat(
            system_prompt=system,
            history=history,
            user_message=message,
            language=language,
            response_json=self.response_json,
        )

        return {"content": raw, "structured_output": None}
