import os


def _require(key: str) -> str:
    val = os.environ.get(key)
    if not val:
        raise RuntimeError(
            f"Required environment variable '{key}' is not set. "
            "Make sure it is configured in the Replit Secrets panel."
        )
    return val


DATABASE_URL: str = _require("DATABASE_URL")
JWT_SECRET: str = _require("JWT_SECRET")
JWT_ALGORITHM: str = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
GEMINI_API_KEY: str = _require("GEMINI_API_KEY")
