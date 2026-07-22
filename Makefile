# ── Axiom — Makefile ──────────────────────────────────────────────────────────
# Run `make help` to see all available targets.

.PHONY: dev dev-backend dev-frontend build \
        test test-backend test-e2e \
        migrate migrate-new \
        docker-build docker-up docker-down docker-logs \
        clean lint help

# ── Development ───────────────────────────────────────────────────────────────

dev: ## Start backend and frontend dev servers concurrently
	@$(MAKE) -j2 dev-backend dev-frontend

dev-backend: ## Start FastAPI with hot reload on :8000
	uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000

dev-frontend: ## Start Vite dev server on :5000
	cd frontend && npm run dev -- --port 5000

# ── Build ─────────────────────────────────────────────────────────────────────

build: ## Build the React frontend for production (output → frontend/dist)
	cd frontend && npm install && npm run build

# ── Testing ───────────────────────────────────────────────────────────────────

test: test-backend test-e2e ## Run the full test suite

test-backend: ## Run backend pytest suite
	pytest

test-e2e: ## Run Playwright E2E tests (backend + frontend must already be running)
	cd frontend && npx playwright test

# ── Database ──────────────────────────────────────────────────────────────────

migrate: ## Apply all pending Alembic migrations
	alembic upgrade head

migrate-new: ## Create a new auto-generated migration (MSG="short description")
	alembic revision --autogenerate -m "$(MSG)"

# ── Docker ────────────────────────────────────────────────────────────────────

docker-build: ## Build all Docker images without starting containers
	docker compose build

docker-up: ## Build images and start all containers in the background
	docker compose up --build -d

docker-down: ## Stop and remove containers (data volume is preserved)
	docker compose down

docker-logs: ## Tail logs from all running containers
	docker compose logs -f

# ── Maintenance ───────────────────────────────────────────────────────────────

clean: ## Remove Python caches and the frontend build artefact
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	rm -rf .pytest_cache frontend/dist

lint: ## Lint Python source with ruff and frontend with ESLint
	ruff check backend/ || true
	cd frontend && npx eslint src/ || true

# ── Help ──────────────────────────────────────────────────────────────────────

help: ## Show this help message
	@echo "Usage: make <target>\n"
	@grep -E '^[a-zA-Z_-]+:.*## ' $(MAKEFILE_LIST) | \
	  awk 'BEGIN {FS = ":.*## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'
