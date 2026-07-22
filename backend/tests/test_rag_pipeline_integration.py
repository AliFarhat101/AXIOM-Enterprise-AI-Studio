"""
Integration test: RAG pipeline end-to-end without hitting the real Gemini API.

Flow:
  1. Register and log in a test user via the real HTTP endpoints (TestClient).
  2. Upload a real sample document via POST /api/documents.
     → The Gemini `embed` call is mocked to return a deterministic fake vector.
  3. Assert the chunks table has rows with non-null embeddings.
  4. Call retrieve_relevant_chunks() directly with a query whose mocked embedding
     is the same fake vector — cosine similarity = 1.0 — and assert the correct
     chunk is returned.
"""
from __future__ import annotations

import os
from pathlib import Path
from unittest.mock import patch

import pytest

# ── Deterministic fake embedding ───────────────────────────────────────────
# gemini-embedding-2 returns 3072-dimensional vectors.  All values identical
# so cosine similarity between any two "fake" vectors is exactly 1.0.
FAKE_DIM = 3072
FAKE_VECTOR: list[float] = [0.1] * FAKE_DIM

SAMPLE_DOC_PATH = Path(__file__).parent / "sample_doc.txt"

# ── Test user credentials ──────────────────────────────────────────────────
TEST_EMAIL = "rag_integration_test@example.com"
TEST_PASSWORD = "IntegrationPass123!"
TEST_NAME = "RAG Integration Tester"


# ── Fixtures ───────────────────────────────────────────────────────────────

@pytest.fixture
def auth_client(client):
    """
    Register and log in a test user once for the whole module.
    Returns the TestClient with the session cookie set.
    """
    # Register (idempotent — ignore 400 if already registered from a prior run)
    client.post(
        "/api/auth/register",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD, "display_name": TEST_NAME},
    )
    resp = client.post(
        "/api/auth/login",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD},
    )
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    return client


# ── Tests ──────────────────────────────────────────────────────────────────

def test_upload_creates_chunks_in_db(auth_client, db):
    """
    Uploading a document through POST /api/documents should chunk the text and
    persist all chunks (with embeddings) to the `chunks` table.
    """
    sample_text = SAMPLE_DOC_PATH.read_bytes()

    with patch("backend.rag.ingest.embed", return_value=FAKE_VECTOR):
        resp = auth_client.post(
            "/api/documents",
            files={"file": ("sample_doc.txt", sample_text, "text/plain")},
        )

    assert resp.status_code == 201, f"Upload failed: {resp.text}"
    doc_data = resp.json()
    doc_id = doc_data["id"]
    assert doc_data["filename"] == "sample_doc.txt"

    # Verify chunks were persisted
    from backend import models
    chunks = (
        db.query(models.Chunk)
        .filter(models.Chunk.document_id == doc_id)
        .all()
    )
    assert len(chunks) > 0, "No chunks created for uploaded document"
    for chunk in chunks:
        assert chunk.content, "Chunk has empty content"
        assert chunk.embedding is not None, f"Chunk {chunk.id} has no embedding"
        assert len(chunk.embedding) == FAKE_DIM, (
            f"Expected embedding dim {FAKE_DIM}, got {len(chunk.embedding)}"
        )


def test_retrieve_returns_correct_chunk(auth_client, db):
    """
    retrieve_relevant_chunks() should return the chunk(s) belonging to the
    test user's document, with similarity ≈ 1.0 (both query and doc vectors are
    the same FAKE_VECTOR so cosine similarity is exactly 1.0).
    The top result must contain content from our sample document.
    """
    from backend import models
    from backend.rag.retrieve import retrieve_relevant_chunks

    # Locate the test user
    user = (
        db.query(models.User)
        .filter(models.User.email == TEST_EMAIL)
        .first()
    )
    assert user is not None, "Test user not found in DB"

    # Patch the embed reference in retrieve.py (it has its own local import).
    # Both query and stored embeddings become FAKE_VECTOR → cosine similarity = 1.0.
    with patch("backend.rag.retrieve.embed", return_value=FAKE_VECTOR):
        results = retrieve_relevant_chunks(
            query="What is retrieval-augmented generation?",
            user_id=user.id,
            db=db,
            top_k=3,
        )

    assert len(results) > 0, "No chunks retrieved"

    top = results[0]
    assert top["similarity"] > 0.99, (
        f"Expected similarity ≈ 1.0 with identical vectors, got {top['similarity']}"
    )

    # The content should come from our sample document
    sample_keywords = {"RAG", "retrieval", "embedding", "cosine", "France", "Napoleon"}
    combined_content = " ".join(r["content"] for r in results)
    matched = [kw for kw in sample_keywords if kw.lower() in combined_content.lower()]
    assert matched, (
        f"None of {sample_keywords} found in retrieved chunks: {combined_content[:200]}"
    )


def test_file_type_rejected(auth_client):
    """Uploading an unsupported file type must return HTTP 400."""
    resp = auth_client.post(
        "/api/documents",
        files={"file": ("malware.exe", b"MZ\x90\x00", "application/octet-stream")},
    )
    assert resp.status_code == 400
    assert "Unsupported file type" in resp.json()["error"]["message"]


def test_oversized_file_rejected(auth_client):
    """Uploading a file larger than 10 MB must return HTTP 413."""
    eleven_mb = b"x" * (11 * 1024 * 1024)
    with patch("backend.rag.ingest.embed", return_value=FAKE_VECTOR):
        resp = auth_client.post(
            "/api/documents",
            files={"file": ("big.txt", eleven_mb, "text/plain")},
        )
    assert resp.status_code == 413
    assert "too large" in resp.json()["error"]["message"].lower()
