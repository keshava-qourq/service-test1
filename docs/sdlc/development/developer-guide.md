# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `a359f47` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
Service-test1 is a generated help desk application scaffold split into two independent apps in one repo. The frontend (frontend/) is an approved Vite + React 19 SPA with Tailwind styling, React Router, React Hook Form/Zod, and a generated openapi-fetch API client; its screens currently run on seeded sample data rather than live calls. The backend (backend/) is a FastAPI 0.115 service with SQLAlchemy 2.0 models, Alembic migrations, and a bcrypt/JWT-based auth router; beyond /health and /auth, routes are typed stubs scaffolded from the approved API spec, pending real implementation. The backend defaults to a local SQLite file for zero-setup development, while docker-compose provides PostgreSQL, Redis and Meilisearch for the full approved architecture (PostgreSQL/pgvector, Redis queue+cache, Meilisearch, S3, Anthropic, SendGrid, Stripe) described in the product brief but not yet wired into code.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for Vite 6 / React 19, LTS 20+ recommended)
- Python 3.12
- pip
- Docker and Docker Compose (for PostgreSQL, Redis, Meilisearch via docker-compose.yml)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository and copy .env.example to .env, filling in any required values
2. (Optional, for the full architecture) run `docker compose up -d` from the repo root to start PostgreSQL, Redis and Meilisearch
3. cd backend && pip install -r requirements.txt
4. cd backend && uvicorn app.main:app --reload  (runs Alembic migrations and seeds initial users on startup; uses SQLite at ./app.db unless DATABASE_URL is set)
5. cd frontend && npm install
6. cd frontend && npm run dev
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `uvicorn app.main:app --reload` | Run the FastAPI backend with auto-reload from backend/ |
| frontend dev | `npm run dev` | Start the Vite dev server for the SPA from frontend/ |
| frontend build | `npm run build` | Bundle the frontend with Vite (does not typecheck) |
| frontend preview | `npm run preview` | Serve the built frontend bundle locally |
| frontend typecheck | `npm run typecheck` | Run tsc --noEmit over the frontend |
| generate API client | `npm run gen:api` | Export the backend's OpenAPI schema and regenerate frontend/src/api/schema.ts via openapi-typescript |
| docker services | `docker compose up -d` | Start PostgreSQL, Redis and Meilisearch containers defined in docker-compose.yml |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend` | FastAPI service: app code, Alembic migrations, tests and scripts |
| `backend/app` | Application package: entrypoint, models, schemas, auth, database, routers, seeding, services |
| `backend/alembic` | Alembic migration environment and versioned schema migrations |
| `backend/tests` | Unit and integration tests (pytest) plus fakes/conftest fixtures |
| `backend/scripts` | Helper scripts: OpenAPI export and a smoke test |
| `frontend` | Vite + React SPA: approved screens, API client, e2e tests |
| `frontend/src` | Application source: blocks (UI building blocks), api client, lib helpers, styles, entrypoint |
| `frontend/src/api` | Generated/typed API client (client.ts, schema.ts) and sample response fixtures |
| `frontend/src/blocks` | Reusable page/UI block components (forms, tables, lists, theme) |
| `frontend/src/lib` | Frontend utilities: API base/session config, navigation, icons, UI helpers |
| `frontend/e2e` | Playwright end-to-end specs and support fixtures |
| `.devcontainer` | VS Code/Codespaces dev container configuration |
| `.quorq` | Quorq platform metadata for this generated project (handoff.json) |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend request/response models inherit ApiModel (app/api_model.py) so all JSON fields are camelCase
- One FastAPI router per architecture component that owns endpoints (app/routers/, app/auth.py), included in app/main.py
- Unimplemented routes return a typed StubResponse rather than failing, keeping the service and its OpenAPI spec complete before handlers are written
- Database schema is managed exclusively via Alembic migrations (backend/alembic/versions/); SQLAlchemy's create_all is not used
- Backend connects to the database lazily (in the FastAPI lifespan), never at import time, so importing the app never opens a connection
- Frontend components and their Vitest tests live side by side under src/; e2e Playwright specs live separately under e2e/
- Frontend calls the backend only through the generated client in src/api/client.ts (regenerated via npm run gen:api), never via raw fetch
- CORS allowed origins come from the ALLOWED_ORIGINS env var (comma-separated), defaulting to local Vite dev origins
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `pytest` | Runs backend unit and integration tests; requires PostgreSQL for integration tests (see TESTING.md); writes JUnit XML to reports/junit/pytest.xml |
| backend lint | `ruff check .` | Lints the backend codebase |
| backend format | `ruff format .` | Formats the backend codebase |
| frontend unit tests | `npm run test` | Runs Vitest component tests under src/, with coverage and JUnit output to reports/junit/vitest.xml |
| frontend e2e tests | `npm run test:e2e` | Runs Playwright specs from e2e/; builds/serves the frontend and boots the backend locally unless E2E_BASE_URL is set |
| frontend e2e browser install | `npm run test:e2e:install` | Installs the Chromium browser Playwright needs |
| frontend lint | `npm run lint` | Runs ESLint over the frontend app |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails to start with an error about alembic.ini or the alembic/ folder missing | Ensure alembic.ini and the alembic/ directory sit beside backend/app/ (the Dockerfile copies both); restore them if deleted. |
| pytest in backend fails or can't import app | Run pytest from the backend/ directory so the pythonpath=. setting in pytest.ini applies, and ensure PostgreSQL is available for integration tests as described in TESTING.md. |
| `npm run build` succeeds but TypeScript errors appear later in CI/deployment | Run `npm run typecheck` (tsc --noEmit) separately, since `npm run build` does not typecheck the frontend. |
| Frontend can't reach the backend (CORS or wrong API URL) | Set VITE_API_BASE_URL for the frontend build and ALLOWED_ORIGINS on the backend to match the frontend's origin; defaults assume backend on localhost:8000 and frontend on localhost:5173. |
| Playwright e2e tests fail to boot the backend | Create a Python virtualenv at backend/.venv with the backend requirements installed, since playwright.config.ts runs the backend via backend/.venv/bin/python. |
<!-- sdlc:auto:end troubleshooting -->
