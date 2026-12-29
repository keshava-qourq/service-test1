# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-001 · approved · source: architecture:summary

Single-tenant help desk: React 19 SPA on its own origin talking to a FastAPI REST API, backed by PostgreSQL 16 (with pgvector) on AWS. Background worker, Redis, Meilisearch, S3, Anthropic, SendGrid and Stripe round out the system.

Components: frontend (React 19 SPA -- ticket inbox, threaded view, admin document area, AI chat, dashboard, billing); api (FastAPI 0.115 -- auth/sessions, RBAC, tickets/replies, attachments, dashboard counts, document upload/management, Meilisearch indexing/search, assistant orchestration, Stripe flow, job enqueueing); worker (Python RQ worker on the API codebase -- consumes document jobs, extracts/chunks text, generates embeddings, stores in pgvector, updates status); embeddings (locally-hosted sentence-transformers model); postgres (PostgreSQL 16 + pgvector -- all relational data and embeddings together); redis (Redis 7 -- queue and dashboard cache); meilisearch (v1.10.3 -- typo-tolerant ticket search); s3 (encrypted document/attachment storage); anthropic (Claude API -- assistant answers with sources); sendgrid (reply notification email); stripe (Checkout test-mode upgrade). Authentication: server-side sessions with an opaque bearer token to work across the two origins, with RBAC for end-user/agent/admin.

**Related:** REQ-STACK, REQ-SERVICES

### ARCH-002 · approved · source: architecture:critical-path:Sign-up, login and session validation

Sign-up stores a bcrypt hash and creates a Free end-user; login issues an opaque server-side session token with expiry; every request validates the token, checks active status and enforces RBAC; logout and admin deactivation revoke sessions.

Email/password sign-up stores a bcrypt hash and creates a Free end-user; login verifies the password and issues an opaque session token stored server-side with an expiry; each request validates the token, checks the account is active and enforces RBAC; logout and admin deactivation revoke sessions.

**Related:** NFR-001, NFR-002, NFR-003, NFR-004, EPIC-001

### ARCH-003 · approved · source: architecture:critical-path:Document upload and background embedding

Admin upload is validated and stored in S3, a Processing record is created and a Redis job enqueued; the worker extracts, chunks, embeds locally and stores vectors in pgvector, then marks the document Ready or Failed.

An admin uploads a PDF/DOCX; the API validates type and size, stores it in S3, creates a Processing document record and enqueues a Redis job. The worker downloads the file, extracts and chunks text, generates local embeddings, stores chunks and vectors in pgvector, and marks the document Ready or Failed.

**Related:** NFR-006, NFR-011, EPIC-005

### ARCH-004 · approved · source: architecture:critical-path:AI assistant retrieval and answer

Pro gate is enforced, the question is embedded locally, pgvector similarity search runs over Ready documents only, and Anthropic answers with sources if relevant passages are found; otherwise the assistant declines.

A Pro end-user or agent/admin asks a question; the API enforces the Pro gate, embeds the question locally, runs a pgvector similarity search over Ready documents only, and if relevant passages are found passes them to Anthropic for an answer with sources; otherwise it declines without a fabricated source.

**Related:** NFR-006, EPIC-006

### ARCH-005 · approved · source: architecture:critical-path:Agent reply and email notification

An agent's reply is appended to the thread, the ticket's updated time and search index refresh, and SendGrid is asked to notify the end-user; failures are recorded without losing the reply.

An agent posts a reply appended to the thread with identity and timestamp; the ticket's updated time changes and the search index refreshes. SendGrid is asked to email the end-user; if the send fails the reply stays saved and the failure is recorded for follow-up.

**Related:** NFR-009, EPIC-002

### ARCH-006 · approved · source: architecture:critical-path:Ticket keyword search with typo tolerance

Ticket search queries Meilisearch filtered to the requesting end-user's own ticket ids, with typo-tolerant matching and an empty-state when nothing matches.

A signed-in end-user searches their own tickets; the API queries Meilisearch filtered to the user's own ticket ids, returning typo-tolerant matches or an empty-state when nothing matches, never exposing other users' tickets.

**Related:** NFR-005, EPIC-003

### ARCH-007 · approved · source: architecture:entities

Relational data model spans users/sessions/tickets/messages/attachments/documents/chunks/email_failures, all in PostgreSQL with embeddings via pgvector.

- users: id, email, password_hash, role, plan, is_active, created_at
- sessions: token, user_id, created_at, last_seen_at, expires_at
- tickets: id, requester_id, subject, description, status, created_at, updated_at
- ticket_messages: id, ticket_id, author_id, body, created_at
- attachments: id, ticket_id, message_id, s3_key, filename, content_type, size_bytes, created_at
- documents: id, uploaded_by, filename, s3_key, content_type, status, error_message, created_at
- document_chunks: id, document_id, chunk_index, passage_text, embedding
- email_failures: id, ticket_id, message_id, error, created_at, resolved

**Related:** NFR-005, NFR-007

### ARCH-008 · approved · source: architecture:endpoints

REST endpoints cover auth/sessions, user admin, tickets/replies/attachments, dashboard, documents, AI assistant, and billing/Stripe.

POST /auth/signup, /auth/login, /auth/logout; GET /users, PATCH /users/{id}; POST /tickets, GET /tickets, GET /tickets/search, GET /tickets/{id}, POST /tickets/{id}/replies, PATCH /tickets/{id}/status; GET /attachments/{id}/download; GET /dashboard/counts; POST /documents, GET /documents, POST /documents/{id}/retry, DELETE /documents/{id}; POST /assistant/ask; GET /billing/plan, POST /billing/checkout, POST /billing/webhook (verifies Stripe signature).

**Related:** NFR-012

### ARCH-009 · approved · source: architecture:deployment-nodes

Deployed on AWS: static SPA on a separate origin, API and worker as Python 3.12 containers, RDS PostgreSQL with pgvector, Redis, Meilisearch and S3 all encrypted at rest/in transit.

- Web SPA: React 19 static build behind a web host (AWS S3 + CloudFront or equivalent), separate origin from the API.
- API service: FastAPI 0.115 under Uvicorn, Python 3.12 container on AWS (ECS/EC2).
- Worker service: RQ document processing worker, Python 3.12 container on AWS, shares the API image.
- PostgreSQL: Amazon RDS for PostgreSQL 16 with pgvector extension, encryption at rest.
- Redis: redis:7-alpine container (or Amazon ElastiCache).
- Meilisearch: getmeili/meilisearch:v1.10.3 container on AWS.
- Amazon S3: bucket for documents/attachments with server-side encryption and TLS.

**Related:** REQ-STACK, NFR-007, NFR-013

### ARCH-010 · approved · source: architecture:technology-decisions

Architecture-phase rationale for the four fixed technology choices, each with alternatives considered.

- Frontend: React 19 (alternatives: Vue, Svelte) -- Vite SPA on a separate origin; reads VITE_API_BASE_URL, sends opaque session token as Authorization: Bearer.
- Backend: FastAPI 0.115 (alternatives: Django REST Framework, Flask) -- coordinates upload/enqueue/embeddings/pgvector/Anthropic plus REST APIs; strong Python embedding/AI SDK ecosystem.
- Database: PostgreSQL 16 (alternatives: MySQL, MongoDB) -- relational data plus embeddings via pgvector in one database, one backup.
- Cloud: AWS (alternatives: Google Cloud, Azure) -- S3 already holds documents/attachments, so hosting app + RDS + storage in one account gives one bill/security control set, with encryption at rest/in transit for PII.

**Related:** REQ-STACK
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
