import os
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from backend.limiter import limiter, rate_limit_exceeded_handler
from backend.routers import auth as auth_router
from backend.routers import documents as documents_router
from backend.routers import agents as agents_router

app = FastAPI(title="Axiom")

# ── Rate limiting ──────────────────────────────────────────────────────────
app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)

# ── CORS ───────────────────────────────────────────────────────────────────
# In development the Vite dev server (port 5000) is a separate origin.
# In production FastAPI serves the built frontend from the same origin, so
# the only extra origins that need CORS are local dev and any replit.app URL.
_CORS_ORIGINS = [
    "http://localhost:5000",
    "http://127.0.0.1:5000",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_CORS_ORIGINS,
    allow_origin_regex=r"https://.*\.replit\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── API routers (registered before static files so /api/* takes priority) ──
app.include_router(auth_router.router)
app.include_router(documents_router.router)
app.include_router(agents_router.router)


# ── Error handlers ─────────────────────────────────────────────────────────

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    # For non-API 404s in production, fall through to the SPA catch-all below.
    # API 404s should still return JSON.
    if exc.status_code == 404 and not request.url.path.startswith("/api"):
        return await _spa_fallback(request)
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.status_code, "message": exc.detail}},
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"error": {"code": 500, "message": "Internal server error"}},
    )


# ── Health probe (startup check) ───────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok"}


# ── Frontend static files ──────────────────────────────────────────────────
# Serve the Vite production build when it exists (production).
# In development the Vite dev server handles the frontend separately.

_DIST = Path(__file__).parent.parent / "frontend" / "dist"
_INDEX = _DIST / "index.html"


async def _spa_fallback(request: Request) -> FileResponse:
    """Return index.html for any non-API route (enables client-side routing)."""
    if _INDEX.exists():
        return FileResponse(_INDEX)
    return JSONResponse(
        status_code=503,
        content={"error": {"code": 503, "message": "Frontend not built."}},
    )


if _DIST.exists():
    # Mount /assets and other static assets produced by Vite
    app.mount("/assets", StaticFiles(directory=str(_DIST / "assets")), name="assets")

    # Root returns index.html — this also satisfies the deployment startup probe
    @app.get("/")
    async def spa_root():
        return FileResponse(_INDEX)

    # Catch-all for all other frontend routes (deep links, refresh on /dashboard, etc.)
    @app.get("/{full_path:path}")
    async def spa_catch_all(full_path: str, request: Request):
        # Let the API routers handle /api/* — this catch-all only fires for unknowns
        # that slipped past the routers (shouldn't happen, but guard anyway).
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")
        return FileResponse(_INDEX)
