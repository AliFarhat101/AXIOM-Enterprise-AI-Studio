"""
slowapi rate-limiter shared across routers.

Key function: authenticated user ID from JWT cookie, falling back to client IP
so unauthenticated abuse is still caught.
"""
from __future__ import annotations

from fastapi import Request
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.util import get_remote_address


def _user_or_ip_key(request: Request) -> str:
    """Use the authenticated user's ID as the rate-limit bucket; fall back to IP."""
    token = request.cookies.get("access_token")
    if token:
        try:
            from backend.auth import decode_token
            user_id = decode_token(token)
            return f"user:{user_id}"
        except Exception:
            pass
    return get_remote_address(request)


limiter = Limiter(key_func=_user_or_ip_key)


def rate_limit_exceeded_handler(request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=429,
        content={
            "error": {
                "code": 429,
                "message": "Too many requests — please wait a moment and try again.",
            }
        },
    )
