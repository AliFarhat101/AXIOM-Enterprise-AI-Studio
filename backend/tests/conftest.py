"""
Pytest configuration for backend tests.

Sets required environment variables BEFORE any backend module is imported,
then wires up an in-memory SQLite database and overrides the FastAPI `get_db`
dependency so every test runs in full isolation without touching the real DB.
"""
import os

# ── Must be set before any backend imports ─────────────────────────────────
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("JWT_SECRET", "test-jwt-secret-key-for-tests-only")
os.environ.setdefault("GEMINI_API_KEY", "fake-api-key-for-tests")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Import Base AFTER env vars are set
from backend.database import Base
from backend.main import app
from backend.deps import get_db

# ── In-memory SQLite engine ────────────────────────────────────────────────
# StaticPool ensures all sessions (TestClient + fixtures) share the same
# underlying connection, so committed data is immediately visible everywhere.
TEST_ENGINE = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(
    autocommit=False, autoflush=False, bind=TEST_ENGINE
)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


# ── Fixtures ───────────────────────────────────────────────────────────────

@pytest.fixture(scope="session", autouse=True)
def create_tables():
    """Create all tables once for the test session, drop them afterwards."""
    Base.metadata.create_all(bind=TEST_ENGINE)
    yield
    Base.metadata.drop_all(bind=TEST_ENGINE)


@pytest.fixture
def client():
    """A synchronous TestClient wired to the test DB."""
    return TestClient(app)


@pytest.fixture
def db():
    """A SQLAlchemy session wired to the same in-memory DB as the TestClient."""
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
