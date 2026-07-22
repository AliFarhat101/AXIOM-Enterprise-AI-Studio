from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile, File, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend import models
from backend.deps import get_current_user, get_db
from backend.limiter import limiter
from backend.rag.chunking import extract_text
from backend.rag.ingest import ingest_document
from backend.rag.retrieve import retrieve_relevant_chunks

router = APIRouter(prefix="/api/documents", tags=["documents"])

ALLOWED_EXTENSIONS = {"pdf", "docx", "xlsx", "txt"}
MAX_FILE_BYTES = 10 * 1024 * 1024   # 10 MB
MAX_DOCS_PER_USER = 20


# ---------------------------------------------------------------------------
# Pydantic response schemas
# ---------------------------------------------------------------------------

class DocumentOut(BaseModel):
    model_config = {"from_attributes": True}

    id: int
    filename: str
    uploaded_at: datetime


class ChunkResult(BaseModel):
    chunk_id: int
    document_id: int
    chunk_index: int
    content: str
    similarity: float


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post("", response_model=DocumentOut, status_code=201)
@limiter.limit("20/minute")
async def upload_document(
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # ── Guardrail: file type ───────────────────────────────────────────────
    filename = file.filename or "upload"
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '.{ext}'. Allowed: PDF, DOCX, XLSX, TXT.",
        )

    content = await file.read()

    # ── Guardrail: file size ───────────────────────────────────────────────
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File is too large ({len(content) // (1024*1024)} MB). Maximum allowed size is 10 MB.",
        )

    # ── Guardrail: per-user document count ────────────────────────────────
    doc_count = (
        db.query(models.Document)
        .filter(models.Document.owner_id == current_user.id)
        .count()
    )
    if doc_count >= MAX_DOCS_PER_USER:
        raise HTTPException(
            status_code=400,
            detail=f"Document limit reached. You can store up to {MAX_DOCS_PER_USER} documents. Delete an existing document to upload a new one.",
        )

    # ── Extract text ───────────────────────────────────────────────────────
    try:
        raw_text = extract_text(filename, content)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Could not extract text: {exc}")

    doc = models.Document(
        owner_id=current_user.id,
        filename=filename,
        mime_type=file.content_type or "application/octet-stream",
        raw_text=raw_text,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    # Embed and store chunks (synchronous — frontend shows loading state)
    try:
        ingest_document(doc.id, raw_text, db)
    except Exception as exc:
        # Don't roll back the document row — partial ingest can be retried
        raise HTTPException(status_code=502, detail=f"Embedding failed: {exc}")

    return doc


@router.get("", response_model=list[DocumentOut])
def list_documents(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return (
        db.query(models.Document)
        .filter(models.Document.owner_id == current_user.id)
        .order_by(models.Document.uploaded_at.desc())
        .all()
    )


@router.delete("/{doc_id}", status_code=200)
def delete_document(
    doc_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    doc = db.get(models.Document, doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your document")

    db.query(models.Chunk).filter(models.Chunk.document_id == doc_id).delete()
    db.delete(doc)
    db.commit()
    return {"ok": True}


@router.get("/search", response_model=list[ChunkResult])
def search_documents(
    q: str = Query(..., min_length=1),
    top_k: int = Query(default=5, ge=1, le=20),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Temporary test endpoint: returns top-k matching chunks for a query."""
    try:
        results = retrieve_relevant_chunks(q, current_user.id, db, top_k=top_k)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Retrieval failed: {exc}")
    return results
