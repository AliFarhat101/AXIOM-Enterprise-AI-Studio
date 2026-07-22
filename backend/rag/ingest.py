"""
Embed text chunks via the Gemini embedding model and persist them to the DB.
"""
from __future__ import annotations

import os

from google import genai
from google.genai import types
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
from sqlalchemy.orm import Session

from backend import models
from backend.rag.chunking import chunk_text

EMBEDDING_MODEL = "gemini-embedding-2"

_client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])


@retry(
    retry=retry_if_exception_type(Exception),
    wait=wait_exponential(multiplier=1, min=2, max=30),
    stop=stop_after_attempt(5),
    reraise=True,
)
def embed(text: str, task_type: str = "RETRIEVAL_DOCUMENT") -> list[float]:
    """Return the embedding vector for *text* using the Gemini embedding model."""
    result = _client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=text,
        config=types.EmbedContentConfig(task_type=task_type),
    )
    return list(result.embeddings[0].values)


def ingest_document(doc_id: int, raw_text: str, db: Session) -> None:
    """Chunk *raw_text*, embed each chunk, and store in the chunks table."""
    chunks = chunk_text(raw_text)

    # Remove any existing chunks for this document (idempotent re-ingest)
    db.query(models.Chunk).filter(models.Chunk.document_id == doc_id).delete()
    db.flush()

    for idx, content in enumerate(chunks):
        embedding = embed(content, task_type="RETRIEVAL_DOCUMENT")
        chunk = models.Chunk(
            document_id=doc_id,
            content=content,
            embedding=embedding,
            chunk_index=idx,
        )
        db.add(chunk)

    db.commit()
