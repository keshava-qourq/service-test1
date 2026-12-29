# Traceability Matrix

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start legend -->
Built from recorded links, not written by a model: requirement key → plan item (`source_stable_key`) → development ticket (`stable_key`) → the ticket's test steps → the last live deployment that started after the work finished. **AC tests** counts the story's acceptance criteria that have a test case, and those whose test cases all passed in the latest finished E2E run. **Tests** counts the tests written for the story, and **Result** how many last passed, how many failed and when, as of this page's generation; the Documentation tab shows them live.
<!-- sdlc:auto:end legend -->

<!-- sdlc:auto:start matrix -->
| Requirement | Epic | Title | Plan items | Sprint | Design | Code | Commits | Ticket | Test step | Tests | Result | AC tests | Deployed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | EPIC-001 | Sign up with email and password | US-001 | 1 | POST /auth/signup, api, postgres, users | backend/alembic/versions/0002_signup.py, backend/app/auth.py, backend/app/errors.py, backend/app/main.py, backend/app/models.py +9 more | 84222d3 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-002 | EPIC-001 | Log in to my account | US-002 | 1 | POST /auth/login, api, postgres, sessions, users | backend/alembic/versions/0003_login.py, backend/app/auth.py, backend/app/errors.py, backend/app/models.py, backend/app/routers/auth.py +5 more | d63e937 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-003 | EPIC-001 | Log out and session expiry | US-003 | 1 | POST /auth/logout, api, postgres, sessions | .env.example, backend/alembic/versions/0004_sessions.py, backend/app/auth.py, backend/app/errors.py, backend/app/models.py +7 more | 334b41c | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-004 | EPIC-001 | Restrict features by role | US-004 | 1 | api, users | backend/app/auth.py, backend/app/errors.py, backend/app/routers/__init__.py, backend/tests/unit/test_auth_roles.py, frontend/src/App.test.tsx +2 more | 93d00c4 | delivered | skipped | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-005 | EPIC-001 | Admin manages users | US-005 | 1 | GET /users, PATCH /users/{id}, api, frontend, postgres, users | backend/app/auth.py, backend/app/errors.py, backend/app/main.py, backend/app/routers/users.py, backend/app/schemas.py +6 more | 2f4e98d | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-006 | EPIC-002 | Raise a support ticket | US-006 | 2 | POST /tickets, api, postgres, tickets | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-007 | EPIC-002 | Attach files to a ticket | US-007 | 2 | GET /attachments/{id}/download, POST /tickets, POST /tickets/{id}/replies, api, attachments, postgres, s3, ticket_messages, tickets | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-008 | EPIC-002 | View and list my own tickets | US-008 | 2 | GET /tickets, api, frontend, tickets | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-009 | EPIC-002 | View ticket detail with status and threaded history | US-009 | 2 | GET /tickets/{id}, api, attachments, frontend, ticket_messages, tickets | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-010 | EPIC-002 | Agent views and filters tickets | US-010 | 2 | GET /tickets, api, frontend, tickets | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-011 | EPIC-002 | Agent replies to a ticket | US-011 | 2 | POST /tickets/{id}/replies, api, postgres, sendgrid, ticket_messages, tickets | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-012 | EPIC-002 | Agent changes ticket status | US-012 | 2 | PATCH /tickets/{id}/status, api, postgres, tickets | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-013 | EPIC-002 | Notify end-user by email when an agent replies | US-013 | 2 | POST /tickets/{id}/replies, api, email_failures, postgres, sendgrid, ticket_messages | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-014 | EPIC-003 | Search my tickets by keyword with typo tolerance | US-014 | 3 | GET /tickets/search, api, meilisearch, tickets | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-015 | EPIC-004 | View ticket count dashboard | US-015 | 3 | GET /dashboard/counts, api, redis, tickets | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-016 | EPIC-005 | Admin uploads a help document | US-016 | 3 | POST /documents, api, documents, postgres, s3 | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-017 | EPIC-005 | Process uploads asynchronously with status | US-017 | 3 | POST /documents, POST /documents/{id}/retry, documents, postgres, redis, worker | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-018 | EPIC-005 | Generate and store document embeddings locally | US-018, US-018-T1, US-018-T2, US-018-T3 | 3 | POST /documents, document_chunks, documents, embeddings, postgres, worker | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-019 | EPIC-005 | Admin views and manages documents | US-019 | 3 | DELETE /documents/{id}, GET /documents, POST /documents/{id}/retry, api, document_chunks, documents, frontend, s3 | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-020 | EPIC-006 | Pro user asks the AI assistant a question | US-020, US-020-T1, US-020-T2, US-020-T3 | 4 | POST /assistant/ask, anthropic, api, document_chunks, documents, postgres | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-021 | EPIC-006 | Show the source passage for an answer | US-021 | 4 | POST /assistant/ask, api, document_chunks, frontend | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-022 | EPIC-006 | Decline when no relevant source is found | US-022 | 4 | POST /assistant/ask, api, document_chunks, postgres | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-023 | EPIC-006 | Gate the assistant behind the Pro plan | US-023 | 4 | POST /assistant/ask, api, postgres, users | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-024 | EPIC-007 | View my plan and upgrade option | US-024 | 4 | GET /billing/plan, api, frontend, users | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-025 | EPIC-007 | Upgrade to Pro via Stripe Checkout | US-025 | 4 | POST /billing/checkout, POST /billing/webhook, api, postgres, stripe, users | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-026 | EPIC-008 | Ticket REST API | US-026 | 5 | GET /tickets, GET /tickets/{id}, POST /tickets, POST /tickets/{id}/replies, api, postgres, ticket_messages, tickets | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-027 | EPIC-008 | User REST API | US-027 | 5 | GET /users, PATCH /users/{id}, api, postgres, users | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-028 | EPIC-009 | Setup documentation | US-028 | 5 | — | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-029 | EPIC-009 | Usage documentation | US-029 | 5 | — | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
<!-- sdlc:auto:end matrix -->
