# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| POST | /auth/login | login | `backend/app/auth.py:194` | — |
| POST | /auth/logout | logout | `backend/app/routers/auth.py:49` | — |
| GET | /auth/me | me | `backend/app/auth.py:217` | — |
| POST | /auth/signup | signup | `backend/app/routers/auth.py:21` | — |
| GET | /health | health | `backend/app/main.py:92` | Liveness probe, and the only route here that is not a stub. |
| GET | /users | list_users | `backend/app/routers/users.py:30` | — |
| PATCH | /users/{user_id} | update_user | `backend/app/routers/users.py:49` | — |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- DELETE /documents/{id}
- GET /attachments/{id}/download
- GET /billing/plan
- GET /dashboard/counts
- GET /documents
- GET /tickets
- GET /tickets/search
- GET /tickets/{id}
- PATCH /tickets/{id}/status
- PATCH /users/{id}
- POST /assistant/ask
- POST /billing/checkout
- POST /billing/webhook
- POST /documents
- POST /documents/{id}/retry
- POST /tickets
- POST /tickets/{id}/replies

**Code only:**

- GET /auth/me
- PATCH /users/{user_id}
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `3f10ec3`
<!-- sdlc:auto:end source -->
