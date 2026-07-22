---
name: RAG pipeline test quirks
description: Non-obvious gotchas when testing the RAG pipeline (embed mocking, DB isolation, Playwright in Replit)
---

## Embedding mock target

`backend.rag.retrieve` imports `embed` from `backend.rag.ingest` at module import time,
creating its own local reference. Patching `backend.rag.ingest.embed` has NO effect on
retrieve calls. Always patch `backend.rag.retrieve.embed` for retrieval tests.

**Why:** Python name binding — `from module import fn` copies the reference at import time.

## Gemini embedding dimensions

`gemini-embedding-2` returns **3072-dimensional** vectors, not 768. FAKE_DIM must be 3072
or cosine similarity will raise a shape mismatch ValueError.

## SQLite in-memory sharing across TestClient + fixtures

Use `StaticPool` from `sqlalchemy.pool` so all sessions (TestClient's override_get_db and
test fixture db sessions) share the same underlying connection and see committed data.

```python
from sqlalchemy.pool import StaticPool
engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
```

## Playwright in Replit

- `@playwright/test` must be installed in `frontend/` — run playwright tests from that directory.
- Playwright's bundled Chromium binary needs `libglib-2.0.so.0` which isn't linked. Install
  system chromium via `installSystemDependencies({ packages: ["chromium"] })` and point
  `executablePath` at the Nix binary.
- Current Nix chromium path: `/nix/store/qa9cnw4v5xkxyip6mb9kxqfq1z4x2dx1-chromium-138.0.7204.100/bin/chromium`
  (this hash will change when chromium is updated — find it again with `which chromium`).
- Pydantic `EmailStr` rejects `.local` TLDs — test emails must use real TLDs like `.com`.
- `waitForURL('**/')` is more robust than `waitForURL('/')` for matching root after auth redirect.
