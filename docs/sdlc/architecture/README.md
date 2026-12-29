# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-001 · approved · source: architecture:summary

Single-tenant help desk: React 19 SPA on a separate origin calls a FastAPI REST API, backed by PostgreSQL 16 with pgvector on AWS.

End-users sign up, raise/search tickets, and (on Pro) ask an AI assistant answered from admin-uploaded documents. Uploads go to S3 and are processed in the background by a Redis-queue worker that extracts text, embeds locally, and stores vectors in pgvector. Ticket search is typo-tolerant via Meilisearch; dashboard counts are cached in Redis; agent replies trigger a SendGrid email; Free-to-Pro upgrades run through Stripe Checkout (test mode). Auth is server-side sessions with an opaque bearer token to work across the two origins, with RBAC for end-user, agent and admin.

**Related:** REQ-STACK-001, REQ-SVC-001

### ARCH-002 · approved · source: architecture:components

Eleven components: web SPA, API, document worker, local embedding model, PostgreSQL+pgvector, Redis, Meilisearch, S3, Anthropic, SendGrid, Stripe.

- frontend: React 19 SPA — sign-in, ticket inbox, threaded view, admin document area, AI chat, dashboard, billing; stores opaque session token, sends Authorization: Bearer.
- api: FastAPI 0.115 — auth/sessions, RBAC, tickets/replies, attachments, dashboard counts, document upload/management, Meilisearch indexing/search, assistant retrieval/answer orchestration, Stripe flow, job enqueueing.
- worker: Python RQ worker (same FastAPI codebase) — consumes document jobs, downloads from S3, extracts/chunks text, embeds, stores in pgvector, updates status to Ready/Failed.
- embeddings: sentence-transformers local model — embeds document chunks and assistant questions on the company's own server.
- postgres: PostgreSQL 16 + pgvector — users, sessions, tickets, messages, attachments metadata, documents, plan status, email-failure records, and embeddings.
- redis: Redis 7 — background job queue plus dashboard-count cache.
- meilisearch: Meilisearch v1.10.3 — typo-tolerant ticket search, scoped to requester.
- s3: Amazon S3 — encrypted object storage for documents and attachments.
- anthropic: Claude API — answers from retrieved passages, supports source display.
- sendgrid: SendGrid API — emails end-user on agent reply.
- stripe: Stripe API — Checkout (test mode) for Free-to-Pro upgrade.

**Related:** REQ-STACK-001, REQ-SVC-001

### ARCH-003 · approved · source: architecture:critical_paths

Five critical paths define the system's core behavior end to end.

- Sign-up/login/session: bcrypt hash on sign-up, Free end-user created; login issues an opaque server-side session token with expiry; every request validates token, checks active status, enforces RBAC; logout/deactivation revoke sessions.
- Document upload & embedding: admin uploads PDF/DOCX, API validates type/size, stores in S3, creates Processing record, enqueues Redis job; worker downloads, extracts/chunks, embeds locally, stores in pgvector, marks Ready/Failed.
- AI assistant retrieval & answer: Pro/agent/admin asks a question; API enforces Pro gate, embeds question locally, runs pgvector similarity search over Ready documents only, passes relevant passages to Anthropic for a sourced answer, or declines without fabricating a source.
- Agent reply & email: reply appended with identity/timestamp, ticket updated-time changes, search index refreshes; SendGrid emails the end-user; on failure, reply stays saved and failure is recorded.
- Ticket keyword search: Meilisearch query filtered to the user's own ticket ids, returning typo-tolerant matches or empty-state, never exposing other users' tickets.

**Related:** REQ-FEAT-SIGNIN, REQ-FEAT-DOCS, REQ-FEAT-ASSISTANT, REQ-FEAT-TICKETS, REQ-FEAT-SEARCH

### ARCH-004 · approved · source: architecture:entities

Eight-table relational data model covering accounts, sessions, tickets/messages/attachments, documents/chunks, and email failures.

- users: id, email, password_hash, role, plan, is_active, created_at.
- sessions: token, user_id, created_at, last_seen_at, expires_at.
- tickets: id, requester_id, subject, description, status, created_at, updated_at.
- ticket_messages: id, ticket_id, author_id, body, created_at.
- attachments: id, ticket_id, message_id, s3_key, filename, content_type, size_bytes, created_at.
- documents: id, uploaded_by, filename, s3_key, content_type, status, error_message, created_at.
- document_chunks: id, document_id, chunk_index, passage_text, embedding.
- email_failures: id, ticket_id, message_id, error, created_at, resolved.

**Related:** REQ-FEAT-SIGNIN, REQ-FEAT-TICKETS, REQ-FEAT-DOCS

### ARCH-005 · approved · source: architecture:endpoints

REST API surface covering auth, users, tickets, documents, dashboard, assistant and billing.

- POST /auth/signup, /auth/login, /auth/logout.
- GET /users, PATCH /users/{id}.
- POST /tickets, GET /tickets (filter+pagination), GET /tickets/search (typo-tolerant, own tickets), GET /tickets/{id}, POST /tickets/{id}/replies, PATCH /tickets/{id}/status.
- GET /attachments/{id}/download (time-limited S3 URL).
- GET /dashboard/counts (cached).
- POST /documents, GET /documents, POST /documents/{id}/retry, DELETE /documents/{id}.
- POST /assistant/ask (Ready-documents only, sourced answer or decline).
- GET /billing/plan, POST /billing/checkout, POST /billing/webhook (Stripe signature verified).

**Related:** REQ-FEAT-SIGNIN, REQ-FEAT-TICKETS, REQ-FEAT-SEARCH, REQ-FEAT-DASHBOARD, REQ-FEAT-DOCS, REQ-FEAT-ASSISTANT, REQ-FEAT-BILLING, REQ-FEAT-APIDOCS

### ARCH-006 · approved · source: architecture:deployment_nodes

Seven deployment nodes on AWS: static SPA, API and worker containers, managed Postgres, Redis, Meilisearch and S3.

- Web SPA: React 19 static build behind S3+CloudFront (or equivalent), separate origin from the API.
- API service: FastAPI 0.115 under Uvicorn, Python 3.12 container on AWS (ECS/EC2).
- Worker service: RQ document-processing worker, Python 3.12 container on AWS, shares the API image.
- PostgreSQL: Amazon RDS PostgreSQL 16 with pgvector, encryption at rest.
- Redis: redis:7-alpine container (or Amazon ElastiCache).
- Meilisearch: getmeili/meilisearch:v1.10.3 container on AWS.
- Amazon S3: bucket for documents/attachments with server-side encryption and TLS.

**Related:** REQ-STACK-001, REQ-SVC-001

### ARCH-007 · approved · source: architecture:technology_decisions

Rationale and alternatives considered for each approved stack choice.

- Frontend: React 19 (vs Vue, Svelte) — Vite SPA on a separate origin, reads API base URL from VITE_API_BASE_URL, sends session token as Authorization: Bearer; chosen for live-updating UI needs.
- Backend: FastAPI 0.115 (vs Django REST Framework, Flask) — coordinates upload/enqueue/local embeddings/pgvector retrieval/Anthropic calls plus clean REST APIs; Python has first-class embedding/AI SDK support.
- Database: PostgreSQL 16 (vs MySQL, MongoDB) — holds relational data and pgvector embeddings together, single backup, no separate vector store.
- Cloud: AWS (vs GCP, Azure) — S3 already chosen for documents/attachments, so hosting app, RDS and object storage in one account gives one bill and one set of security controls with encryption at rest/in transit.

**Related:** REQ-STACK-001
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| frontend | Web SPA | React 19 | React single-page app serving sign-in, ticket inbox, threaded ticket view, admin document area with live Processing/Ready/Failed states, AI assistant chat, dashboard and billing screens; stores the opaque session token and sends it as Authorization: Bearer on every call. | api |
| api | Backend API | FastAPI 0.115 | FastAPI REST API: authentication and sessions, RBAC, tickets and threaded replies, attachments, dashboard counts, document upload and management, Meilisearch indexing/search, AI assistant retrieval and answer orchestration, Stripe upgrade flow, and enqueueing document jobs. | postgres, redis, meilisearch, s3, anthropic, sendgrid, stripe, embeddings |
| worker | Document Processing Worker | Python RQ worker (FastAPI 0.115 codebase) | Consumes document jobs from the Redis queue, downloads the file from S3, extracts and chunks PDF/DOCX text, generates embeddings with the local model, stores chunks and vectors in pgvector, and updates document status to Ready or Failed. | redis, postgres, s3, embeddings |
| embeddings | Local Embedding Model | sentence-transformers (local model) | Locally-hosted sentence-transformer model that turns document chunks and assistant questions into vectors on the company's own server, so document text is never sent to an external embedding service. | — |
| postgres | PostgreSQL + pgvector | PostgreSQL 16 | Relational store for users, sessions, tickets, threaded messages, attachments metadata, documents, plan status and email-failure records, plus document embeddings via pgvector in the same database. | — |
| redis | Redis Queue & Cache | Redis 7 (redis:7-alpine) | Background job queue for document processing and cache for dashboard ticket counts. | — |
| meilisearch | Meilisearch | Meilisearch v1.10.3 | Typo-tolerant keyword search index of tickets, queried scoped to the requesting end-user's own tickets. | — |
| s3 | Amazon S3 | Amazon S3 | Durable, encrypted object storage for uploaded help documents and ticket attachments. | — |
| anthropic | Anthropic (Claude) | Anthropic Claude API | Answers Pro users' questions from the retrieved document passages and supports showing the source passage. | — |
| sendgrid | SendGrid | SendGrid API | Sends the end-user an email when an agent replies to their ticket. | — |
| stripe | Stripe | Stripe API | Hosts Stripe Checkout (test mode) for the Free-to-Pro upgrade, keeping all card data with Stripe. | — |

```mermaid
graph TD
  c_frontend["Web SPA"]
  c_api["Backend API"]
  c_worker["Document Processing Worker"]
  c_embeddings["Local Embedding Model"]
  c_postgres["PostgreSQL + pgvector"]
  c_redis["Redis Queue & Cache"]
  c_meilisearch["Meilisearch"]
  c_s3["Amazon S3"]
  c_anthropic["Anthropic (Claude)"]
  c_sendgrid["SendGrid"]
  c_stripe["Stripe"]
  c_frontend --> c_api
  c_api --> c_postgres
  c_api --> c_redis
  c_api --> c_meilisearch
  c_api --> c_s3
  c_api --> c_anthropic
  c_api --> c_sendgrid
  c_api --> c_stripe
  c_api --> c_embeddings
  c_worker --> c_redis
  c_worker --> c_postgres
  c_worker --> c_s3
  c_worker --> c_embeddings
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Sign-up, login and session validation

Email/password sign-up stores a bcrypt hash and creates a Free end-user; login verifies the password and issues an opaque session token stored server-side with an expiry; each request validates the token, checks the account is active and enforces RBAC; logout and admin deactivation revoke sessions.

- **Components:** frontend, api, postgres
- **Modules:** auth.routes, auth.service, auth.sessions, auth.rbac
- **Key functions:** hash_password(plain), verify_password(plain, hash), create_session(user_id), validate_bearer_token(token), require_role(roles), revoke_user_sessions(user_id)

```mermaid
sequenceDiagram
  participant U as Browser SPA
  participant A as API
  participant DB as PostgreSQL
  U->>A: POST /auth/login email and password
  A->>DB: fetch user by email
  A->>A: verify_password and check is_active
  A->>DB: insert session with opaque token and expiry
  A-->>U: 200 token in body
  U->>A: GET /tickets Authorization Bearer token
  A->>DB: load session and check expiry and active
  A-->>U: 200 tickets or 401
```

### Document upload and background embedding

An admin uploads a PDF/DOCX; the API validates type and size, stores it in S3, creates a Processing document record and enqueues a Redis job. The worker downloads the file, extracts and chunks text, generates local embeddings, stores chunks and vectors in pgvector, and marks the document Ready or Failed.

- **Components:** frontend, api, s3, redis, worker, embeddings, postgres
- **Modules:** documents.routes, documents.service, worker.jobs, ingest.extract, ingest.chunk, ingest.embed
- **Key functions:** validate_upload(file), store_document(file), enqueue_processing(document_id), process_document(document_id), extract_text(bytes, content_type), chunk_text(text), embed_chunks(chunks)

```mermaid
sequenceDiagram
  participant Admin as Admin SPA
  participant A as API
  participant S3 as Amazon S3
  participant Q as Redis Queue
  participant W as Worker
  participant M as Local Model
  participant DB as PostgreSQL pgvector
  Admin->>A: POST /documents PDF or DOCX
  A->>S3: put object
  A->>DB: insert document status Processing
  A->>Q: enqueue process_document
  A-->>Admin: 201 document Processing
  W->>Q: pick up job
  W->>S3: get object
  W->>W: extract and chunk text
  W->>M: embed chunks
  W->>DB: insert chunks and vectors then set Ready or Failed
```

### AI assistant retrieval and answer

A Pro end-user or agent/admin asks a question; the API enforces the Pro gate, embeds the question locally, runs a pgvector similarity search over Ready documents only, and if relevant passages are found passes them to Anthropic for an answer with sources; otherwise it declines without a fabricated source.

- **Components:** frontend, api, embeddings, postgres, anthropic
- **Modules:** assistant.routes, assistant.service, assistant.retrieval, auth.rbac
- **Key functions:** require_assistant_access(user), embed_query(question), retrieve_passages(vector, top_k), answer_from_context(question, passages)

```mermaid
sequenceDiagram
  participant U as User SPA
  participant A as API
  participant M as Local Model
  participant DB as PostgreSQL pgvector
  participant C as Anthropic
  U->>A: POST /assistant/ask question
  A->>A: check Pro or agent or admin
  A->>M: embed_query
  A->>DB: similarity search over Ready docs
  alt relevant passages found
    A->>C: answer_from_context question and passages
    A-->>U: answer with source document and passage
  else none relevant
    A-->>U: cannot answer from available documents
  end
```

### Agent reply and email notification

An agent posts a reply appended to the thread with identity and timestamp; the ticket's updated time changes and the search index refreshes. SendGrid is asked to email the end-user; if the send fails the reply stays saved and the failure is recorded for follow-up.

- **Components:** frontend, api, postgres, sendgrid, meilisearch
- **Modules:** tickets.routes, tickets.service, notify.email, search.index
- **Key functions:** post_reply(ticket_id, author_id, body), reindex_ticket(ticket_id), send_reply_notification(to_email, ticket_id, subject), record_email_failure(ticket_id, message_id, error)

```mermaid
sequenceDiagram
  participant Ag as Agent SPA
  participant A as API
  participant DB as PostgreSQL
  participant SG as SendGrid
  Ag->>A: POST /tickets/42/replies body
  A->>DB: insert message and update ticket updated_at
  A->>SG: send_reply_notification
  alt send ok
    A-->>Ag: 201 reply saved
  else send fails
    A->>DB: record_email_failure
    A-->>Ag: 201 reply saved email queued for follow-up
  end
```

### Ticket keyword search with typo tolerance

A signed-in end-user searches their own tickets; the API queries Meilisearch filtered to the user's own ticket ids, returning typo-tolerant matches or an empty-state when nothing matches, never exposing other users' tickets.

- **Components:** frontend, api, meilisearch
- **Modules:** search.routes, search.service
- **Key functions:** search_tickets(user_id, query), build_owner_filter(user_id)

```mermaid
sequenceDiagram
  participant U as User SPA
  participant A as API
  participant M as Meilisearch
  U->>A: GET /tickets/search q=pasword
  A->>M: search with filter requester_id equals user
  M-->>A: typo-tolerant matches scoped to owner
  A-->>U: results or empty-state
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Web SPA | React 19 static build | Static files behind a web host (AWS S3 + CloudFront or equivalent), separate origin from the API | CDN-served static assets | dev |
| API service | FastAPI 0.115 under Uvicorn | Python 3.12 container on AWS (ECS/EC2) | 1-2 instances at this scale | dev |
| Worker service | RQ document processing worker | Python 3.12 container on AWS, shares the API image | 1 worker process | dev |
| PostgreSQL | PostgreSQL 16 with pgvector extension | Amazon RDS for PostgreSQL 16 with encryption at rest | Single instance, backups enabled | dev |
| Redis | Redis 7 queue and cache | redis:7-alpine container (or Amazon ElastiCache) | Single node | dev |
| Meilisearch | Meilisearch v1.10.3 | getmeili/meilisearch:v1.10.3 container on AWS | Single node | dev |
| Amazon S3 | S3 bucket for documents and attachments | AWS S3 with server-side encryption and TLS | Managed | dev |

| Source | Target | Protocol |
|---|---|---|
| Web SPA | API service | HTTPS (Authorization Bearer token) |
| API service | PostgreSQL | TLS (PostgreSQL wire) |
| API service | Redis | TCP (enqueue and cache) |
| API service | Meilisearch | HTTPS |
| API service | Amazon S3 | HTTPS |
| Worker service | Redis | TCP (dequeue) |
| Worker service | PostgreSQL | TLS (PostgreSQL wire) |
| Worker service | Amazon S3 | HTTPS |

```mermaid
graph LR
  n_Web_SPA["Web SPA<br/>React 19 static build"]
  n_API_service["API service<br/>FastAPI 0.115 under Uvicorn"]
  n_Worker_service["Worker service<br/>RQ document processing worker"]
  n_PostgreSQL["PostgreSQL<br/>PostgreSQL 16 with pgvector extension"]
  n_Redis["Redis<br/>Redis 7 queue and cache"]
  n_Meilisearch["Meilisearch<br/>Meilisearch v1.10.3"]
  n_Amazon_S3["Amazon S3<br/>S3 bucket for documents and attachments"]
  n_Web_SPA -->|"HTTPS (Authorization Bearer token)"| n_API_service
  n_API_service -->|"TLS (PostgreSQL wire)"| n_PostgreSQL
  n_API_service -->|"TCP (enqueue and cache)"| n_Redis
  n_API_service -->|"HTTPS"| n_Meilisearch
  n_API_service -->|"HTTPS"| n_Amazon_S3
  n_Worker_service -->|"TCP (dequeue)"| n_Redis
  n_Worker_service -->|"TLS (PostgreSQL wire)"| n_PostgreSQL
  n_Worker_service -->|"HTTPS"| n_Amazon_S3
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | React 19 | [ADR-0001](adr/frontend.md) |
| Backend | FastAPI 0.115 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | AWS | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->
