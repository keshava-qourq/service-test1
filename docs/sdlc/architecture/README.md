# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-001 · approved · source: architecture:summary

Service-test1 is a single-tenant help desk SPA + REST API with a background document-processing pipeline and a Pro-gated AI assistant over admin-uploaded documents.

React 19 SPA calls a FastAPI 0.115 API on a separate origin, backed by PostgreSQL 16 with pgvector. Uploads go to S3 and are processed by a Redis-queued RQ worker that extracts/chunks text, embeds locally, and stores vectors in pgvector. Ticket search uses Meilisearch; dashboard counts are cached in Redis; agent replies trigger SendGrid email; Free-to-Pro upgrades use Stripe Checkout test mode. Auth is server-side sessions with an opaque bearer token (required because frontend and API are on separate origins), with RBAC for end-user, agent, admin. Approved, version 1.

### ARCH-COMP-FRONTEND · approved · source: architecture:components.frontend

React 19 SPA serves sign-in, ticket inbox/thread view, admin document area, AI assistant chat, dashboard and billing screens.

Stores the opaque session token client-side and sends it as `Authorization: Bearer` on every API call. Surfaces live Processing/Ready/Failed states for admin document uploads.

**Related:** ARCH-TECH-FRONTEND

### ARCH-COMP-API · approved · source: architecture:components.api

FastAPI 0.115 REST API is the single backend coordinating auth, tickets, documents, search, the AI assistant, and billing.

Responsibilities: authentication/sessions, RBAC, tickets and threaded replies, attachments, dashboard counts, document upload/management, Meilisearch indexing/search, AI assistant retrieval/answer orchestration, Stripe upgrade flow, and enqueueing document jobs to Redis.

**Related:** ARCH-TECH-BACKEND, ARCH-CRIT-AUTH, ARCH-CRIT-DOCUPLOAD, ARCH-CRIT-ASSISTANT, ARCH-CRIT-REPLY, ARCH-CRIT-SEARCH

### ARCH-COMP-WORKER · approved · source: architecture:components.worker

Python RQ worker (same codebase/image as the API) consumes document jobs and performs the background processing pipeline.

Downloads the file from S3, extracts and chunks PDF/DOCX text, generates embeddings with the local model, stores chunks and vectors in pgvector, and updates document status to Ready or Failed.

**Related:** ARCH-CRIT-DOCUPLOAD, ARCH-COMP-REDIS, ARCH-COMP-S3, ARCH-COMP-EMBEDDINGS, ARCH-COMP-POSTGRES

### ARCH-COMP-EMBEDDINGS · approved · source: architecture:components.embeddings

Locally-hosted sentence-transformers model turns document chunks and assistant questions into vectors.

Runs on the company's own server so document text is never sent to an external embedding service -- a stated privacy constraint of this design.

**Related:** ARCH-COMP-WORKER, ARCH-CRIT-ASSISTANT

### ARCH-COMP-POSTGRES · approved · source: architecture:components.postgres

PostgreSQL 16 with pgvector is the single relational and vector store for the whole system.

Holds users, sessions, tickets, threaded messages, attachments metadata, documents, plan status, email-failure records, and document embeddings via pgvector in the same database -- chosen so tickets and the AI search index are backed up together with no separate vector store.

**Related:** ARCH-TECH-DB, ARCH-DATA-AUTH, ARCH-DATA-TICKETS, ARCH-DATA-DOCS

### ARCH-COMP-REDIS · approved · source: architecture:components.redis

Redis 7 serves two roles: background job queue for document processing and cache for dashboard ticket counts.

redis:7-alpine container (or Amazon ElastiCache in deployment).

**Related:** ARCH-CRIT-DOCUPLOAD, ARCH-COMP-WORKER

### ARCH-COMP-MEILISEARCH · approved · source: architecture:components.meilisearch

Meilisearch v1.10.3 provides a typo-tolerant keyword search index of tickets.

Queried scoped to the requesting end-user's own tickets, never exposing other users' tickets.

**Related:** ARCH-CRIT-SEARCH

### ARCH-COMP-S3 · approved · source: architecture:components.s3

Amazon S3 is the durable, encrypted object store for uploaded help documents and ticket attachments.

Server-side encryption and TLS, per the deployment node description.

**Related:** ARCH-CRIT-DOCUPLOAD

### ARCH-COMP-ANTHROPIC · approved · source: architecture:components.anthropic

Anthropic Claude API answers Pro users' questions from retrieved document passages.

Supports showing the source passage alongside the answer; only called after a pgvector similarity search finds relevant passages.

**Related:** ARCH-CRIT-ASSISTANT

### ARCH-COMP-SENDGRID · approved · source: architecture:components.sendgrid

SendGrid API sends the end-user an email when an agent replies to their ticket.

If the send fails, the reply remains saved and the failure is recorded for follow-up (see email_failures entity).

**Related:** ARCH-CRIT-REPLY

### ARCH-COMP-STRIPE · approved · source: architecture:components.stripe

Stripe hosts Checkout (test mode) for the Free-to-Pro upgrade.

All card data stays with Stripe; the API only starts the Checkout session and receives webhook completion events.

**Related:** ARCH-API-BILLING

### ARCH-CRIT-AUTH · approved · source: architecture:critical_paths.Sign-up, login and session validation

Email/password sign-up and login issue an opaque, server-side session token validated on every request.

Sign-up stores a bcrypt hash and creates a Free end-user. Login verifies the password and issues an opaque session token stored server-side with an expiry. Each request validates the token, checks the account is active, and enforces RBAC. Logout and admin deactivation revoke sessions.

**Related:** ARCH-COMP-API, ARCH-DATA-AUTH, ARCH-API-AUTH

### ARCH-CRIT-DOCUPLOAD · approved · source: architecture:critical_paths.Document upload and background embedding

Admin-uploaded PDF/DOCX files are stored in S3 and processed asynchronously into pgvector embeddings.

API validates type and size, stores the file in S3, creates a Processing document record, and enqueues a Redis job. The worker downloads the file, extracts and chunks text, generates local embeddings, stores chunks and vectors in pgvector, and marks the document Ready or Failed.

**Related:** ARCH-COMP-API, ARCH-COMP-WORKER, ARCH-COMP-S3, ARCH-COMP-REDIS, ARCH-COMP-EMBEDDINGS, ARCH-COMP-POSTGRES, ARCH-API-DOCS

### ARCH-CRIT-ASSISTANT · approved · source: architecture:critical_paths.AI assistant retrieval and answer

A Pro end-user or agent/admin asks a question that is answered only from Ready documents, with a source, or declined.

API enforces the Pro gate, embeds the question locally, runs a pgvector similarity search over Ready documents only; if relevant passages are found they are passed to Anthropic for an answer with sources, otherwise the assistant declines rather than fabricating a source.

**Related:** ARCH-COMP-API, ARCH-COMP-EMBEDDINGS, ARCH-COMP-ANTHROPIC, ARCH-COMP-POSTGRES, ARCH-API-ASSISTANT

### ARCH-CRIT-REPLY · approved · source: architecture:critical_paths.Agent reply and email notification

Agent replies are appended to the ticket thread, the search index refreshes, and the end-user is emailed via SendGrid.

Reply is appended with identity and timestamp; the ticket's updated time changes and the search index refreshes. SendGrid is asked to email the end-user; if the send fails the reply stays saved and the failure is recorded for follow-up.

**Related:** ARCH-COMP-API, ARCH-COMP-SENDGRID, ARCH-COMP-MEILISEARCH, ARCH-DATA-TICKETS, ARCH-API-TICKETS

### ARCH-CRIT-SEARCH · approved · source: architecture:critical_paths.Ticket keyword search with typo tolerance

Signed-in end-users search only their own tickets with typo tolerance via Meilisearch.

API queries Meilisearch filtered to the user's own ticket ids, returning typo-tolerant matches or an empty-state when nothing matches; other users' tickets are never exposed.

**Related:** ARCH-COMP-API, ARCH-COMP-MEILISEARCH, ARCH-API-TICKETS

### ARCH-DATA-AUTH · approved · source: architecture:entities

Auth data model: users and sessions tables back sign-up, login, RBAC and session validation.

users: id, email, password_hash, role, plan, is_active, created_at. sessions: token, user_id, created_at, last_seen_at, expires_at.

**Related:** ARCH-CRIT-AUTH, ARCH-COMP-POSTGRES

### ARCH-DATA-TICKETS · approved · source: architecture:entities

Ticketing data model: tickets, their threaded messages, attachments, and recorded email-send failures.

tickets: id, requester_id, subject, description, status, created_at, updated_at. ticket_messages: id, ticket_id, author_id, body, created_at. attachments: id, ticket_id, message_id, s3_key, filename, content_type, size_bytes, created_at. email_failures: id, ticket_id, message_id, error, created_at, resolved.

**Related:** ARCH-CRIT-REPLY, ARCH-CRIT-SEARCH, ARCH-COMP-POSTGRES

### ARCH-DATA-DOCS · approved · source: architecture:entities

Document/AI data model: documents and their chunks with embeddings, supporting the processing pipeline and assistant retrieval.

documents: id, uploaded_by, filename, s3_key, content_type, status, error_message, created_at. document_chunks: id, document_id, chunk_index, passage_text, embedding.

**Related:** ARCH-CRIT-DOCUPLOAD, ARCH-CRIT-ASSISTANT, ARCH-COMP-POSTGRES

### ARCH-API-AUTH · approved · source: architecture:endpoints

Auth and user-management endpoints: signup, login, logout, and admin user listing/role changes.

POST /auth/signup (rejects already-registered email); POST /auth/login (opaque token in body, generic error on bad credentials, distinct error on deactivated account); POST /auth/logout (revokes current token); GET /users (admin lists email/role/active status); PATCH /users/{id} (admin changes role or deactivates, revoking sessions).

**Related:** ARCH-CRIT-AUTH, ARCH-DATA-AUTH

### ARCH-API-TICKETS · approved · source: architecture:endpoints

Ticket lifecycle endpoints: create, list, search, view, reply, status change, and attachment download.

POST /tickets (raise ticket, created Open); GET /tickets (own for end-user, all for agent/admin; status filter + pagination); GET /tickets/search (typo-tolerant, scoped to own tickets); GET /tickets/{id} (detail + thread, access denied to non-raisers); POST /tickets/{id}/replies (agent reply, triggers SendGrid); PATCH /tickets/{id}/status (Open/In Progress/Resolved/Closed); GET /attachments/{id}/download (time-limited S3 URL, access-checked).

**Related:** ARCH-CRIT-REPLY, ARCH-CRIT-SEARCH, ARCH-DATA-TICKETS

### ARCH-API-DOCS · approved · source: architecture:endpoints

Admin document-management endpoints: upload, list, retry, and delete.

POST /documents (admin uploads PDF/DOCX, stores in S3, creates Processing record, enqueues job); GET /documents (list with name/upload time/status); POST /documents/{id}/retry (re-enqueue a Failed document); DELETE /documents/{id} (removes S3 file, record, and pgvector chunks).

**Related:** ARCH-CRIT-DOCUPLOAD, ARCH-DATA-DOCS

### ARCH-API-ASSISTANT · approved · source: architecture:endpoints

POST /assistant/ask lets a Pro end-user or agent/admin ask a question answered over Ready documents only.

Returns an answer with source document and passage, or declines when no relevant source is found.

**Related:** ARCH-CRIT-ASSISTANT

### ARCH-API-BILLING · approved · source: architecture:endpoints

Billing endpoints expose the caller's plan and drive the Stripe Checkout upgrade flow.

GET /billing/plan (current plan and what Pro unlocks); POST /billing/checkout (starts Stripe Checkout test-mode session, returns redirect URL); POST /billing/webhook (receives Checkout completion events to set account to Pro, verifies Stripe signature).

**Related:** ARCH-COMP-STRIPE

### ARCH-API-DASHBOARD · approved · source: architecture:endpoints

GET /dashboard/counts returns ticket counts by status, served from the Redis cache.

Scoped to the caller's own tickets for end-users and to all tickets for agents/admins, served from the Redis cache within the cache window.

**Related:** ARCH-COMP-REDIS

### ARCH-DEPLOY-001 · approved · source: architecture:deployment_nodes

All-AWS deployment topology: static SPA on its own origin, containerized API/worker, managed Postgres, and containerized Redis/Meilisearch.

Web SPA: React 19 static build behind a web host (AWS S3 + CloudFront or equivalent), separate origin from the API. API service: FastAPI/Uvicorn, Python 3.12 container on AWS (ECS/EC2). Worker service: RQ worker, Python 3.12 container on AWS, shares the API image. PostgreSQL: PostgreSQL 16 + pgvector on Amazon RDS with encryption at rest. Redis: redis:7-alpine container (or Amazon ElastiCache). Meilisearch: getmeili/meilisearch:v1.10.3 container on AWS. S3: bucket for documents and attachments, server-side encryption and TLS.

**Related:** ARCH-COMP-FRONTEND, ARCH-COMP-API, ARCH-COMP-WORKER, ARCH-COMP-POSTGRES, ARCH-COMP-REDIS, ARCH-COMP-MEILISEARCH, ARCH-COMP-S3

### ARCH-TECH-FRONTEND · approved · source: architecture:technology_decisions.Frontend

React 19 chosen over Vue/Svelte for the SPA.

Built as a Vite SPA on a separate origin from the API; handles the live-updating ticket inbox, threaded view, admin Processing/Ready/Failed states and chat assistant. Reads API base URL from VITE_API_BASE_URL and sends the opaque session token as Authorization: Bearer.

**Related:** ARCH-COMP-FRONTEND

### ARCH-TECH-BACKEND · approved · source: architecture:technology_decisions.Backend

FastAPI 0.115 chosen over Django REST Framework/Flask for the backend.

Coordinates the AI and document workflow in Python: upload, enqueue, local embeddings, pgvector retrieval and Anthropic calls, plus ticket/agent/admin REST APIs. Rationale given: the Python ecosystem gives first-class embedding and AI SDK support.

**Related:** ARCH-COMP-API

### ARCH-TECH-DB · approved · source: architecture:technology_decisions.Database

PostgreSQL 16 chosen over MySQL/MongoDB as the single data store.

Holds relational data (users, sessions, tickets, threaded messages, documents, plan status) and document embeddings via pgvector in the same database, so tickets and the AI search index are backed up together with no separate vector store.

**Related:** ARCH-COMP-POSTGRES

### ARCH-TECH-CLOUD · approved · source: architecture:technology_decisions.Cloud

AWS chosen over Google Cloud/Azure as the single cloud provider.

S3 already holds uploaded documents and attachments, so hosting the app, RDS PostgreSQL and object storage in one AWS account gives one bill and one set of security controls, with encryption at rest and in transit for PII in tickets and documents.

**Related:** ARCH-DEPLOY-001, ARCH-COMP-S3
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
