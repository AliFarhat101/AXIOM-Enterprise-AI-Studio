"""
Cosine-similarity retrieval over a user's embedded chunks.
"""
from __future__ import annotations

import numpy as np
from sqlalchemy.orm import Session

from backend import models
from backend.rag.ingest import embed


def _cosine(a: list[float], b: list[float]) -> float:
    va = np.array(a, dtype=np.float32)
    vb = np.array(b, dtype=np.float32)
    denom = np.linalg.norm(va) * np.linalg.norm(vb)
    if denom == 0:
        return 0.0
    return float(np.dot(va, vb) / denom)


def retrieve_relevant_chunks(
    query: str,
    user_id: int,
    db: Session,
    top_k: int = 5,
) -> list[dict]:
    """
    Embed *query*, compare against every chunk owned by *user_id*, and
    return the top-k most similar chunks with their similarity scores.
    """
    query_embedding = embed(query, task_type="RETRIEVAL_QUERY")

    # Load only chunks belonging to the requesting user
    chunks = (
        db.query(models.Chunk)
        .join(models.Document, models.Chunk.document_id == models.Document.id)
        .filter(models.Document.owner_id == user_id)
        .all()
    )

    scored: list[tuple[float, models.Chunk]] = []
    for chunk in chunks:
        if not chunk.embedding:
            continue
        score = _cosine(query_embedding, chunk.embedding)
        scored.append((score, chunk))

    scored.sort(key=lambda x: x[0], reverse=True)

    return [
        {
            "chunk_id": chunk.id,
            "document_id": chunk.document_id,
            "chunk_index": chunk.chunk_index,
            "content": chunk.content,
            "similarity": round(score, 4),
        }
        for score, chunk in scored[:top_k]
    ]
