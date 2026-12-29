# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-TECH-001 · approved · source: requirements:technology stack

Product owner approved an exact technology stack: FastAPI backend, AWS cloud, PostgreSQL 16 database, React 19 frontend. Substitutions are not permitted.

- Backend: FastAPI 0.115 -- chosen because the core backend work (queueing uploads, running a local embedding model, pgvector storage, retrieval, calling Anthropic) is strongest in the Python ecosystem; FastAPI gives clean ticket/agent/admin APIs; fits a few-hundred-user scale.
- Cloud: AWS -- keeps files (S3), database and app in one account/bill/security-control set; appropriate for a single-company tool handling PII; scales well past the target need.
- Database: PostgreSQL 16 -- holds relational data (users, roles, tickets, threaded replies, plan status, document records) and document embeddings via pgvector in the same database, avoiding a separate vector database.
- Frontend: React 19 -- supports the several live-updating interactive screens needed (ticket inbox, threaded conversation view, admin upload area with Processing/Ready/Failed states, chat-style assistant).

### REQ-SVC-001 · approved · source: requirements:services

Product owner approved the exact set of runtime services and SaaS integrations needed to support uploads, search, AI, email and billing.

- Vector store: pgvector in PostgreSQL (known) -- stores help-document embeddings for AI retrieval, no separate search engine.
- Queue: Redis as a queue (container redis:7-alpine) -- runs document processing in background (Processing -> Ready/Failed) and also caches dashboard ticket counts.
- Search: Meilisearch (container getmeili/meilisearch:v1.10.3) -- powers typo-tolerant keyword ticket search.
- File storage: Amazon S3 (saas; env AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, S3_BUCKET) -- durable storage for uploaded help documents and ticket attachments.
- AI provider: Anthropic/Claude (saas; env ANTHROPIC_API_KEY) -- answers Pro users' questions over Ready documents and shows the source passage.
- Embeddings: Local model on the server (known) -- turns documents into vectors without sending text to an external embedding service, per PII sensitivity.
- Email: SendGrid (saas; env SENDGRID_API_KEY) -- emails end-user when an agent replies to their ticket.
- Payments: Stripe (saas; env STRIPE_SECRET_KEY) -- handles Free-to-Pro upgrade via Stripe Checkout test mode, keeping card data out of the app.
Required API keys/env vars overall: ANTHROPIC_API_KEY, AWS_ACCESS_KEY_ID, AWS_REGION, AWS_SECRET_ACCESS_KEY, REDIS_URL, S3_BUCKET, SENDGRID_API_KEY, STRIPE_SECRET_KEY.

### REQ-SCOPE-001 · approved · source: requirements:scope

Requirements v1 approved with a lightweight delivery scope covering account sign-up/login, ticketing, dashboards, REST APIs and basic setup/usage docs.

Delivery scope: lightweight. Requirements version: 1. Capabilities in scope: email/password sign-up and login; raising a support ticket with subject and description; viewing and listing your own tickets; ticket detail view with status and threaded message history; ticket count dashboard; ticket and user REST APIs; basic setup and usage documentation; standard ticket statuses (Open / In Progress / Resolved / Closed); optional file attachments on a ticket. No explicit out-of-scope list was provided beyond the accepted-risk non-functional requirements (small scale, no industry compliance regime, web-only, single tenant).

### REQ-FEAT-001 · approved · source: requirements:feature:Sign-in & accounts

Covers account sign-up, login, logout/session expiry, role-based access restriction, and admin user management across end-user, agent and admin roles.

- Sign up with email and password: minimum-length password required; new account gets end-user role on Free plan and is signed in; duplicate email is refused with a clear message.
- Log in: correct credentials go to dashboard; wrong password shows a generic invalid-credentials message; deactivated account told it is not active.
- Log out and session expiry: logout ends session immediately; inactivity beyond a configured period expires the session, requiring re-login.
- Restrict features by role: three roles (end-user, support agent, admin); end-users blocked from agent/admin areas, agents blocked from admin-only actions, unauthenticated requests sent to log in.
- Admin manages users: admin views users' email/role/active status, changes role or deactivates; role changes apply on next request, deactivation stops login and ends current access.

### REQ-FEAT-002 · approved · source: requirements:feature:Support tickets

Covers raising tickets with optional attachments, listing and viewing tickets with threaded history, and agent queue/reply/status-change workflows with email notification.

- Raise a ticket: non-empty subject and description required; saved as Open, linked to user, timestamped; empty fields show validation message and nothing saves.
- Attach files: one or more files of allowed type/size on ticket or reply, stored as downloadable attachments; disallowed type or oversize rejected with explanatory message without blocking the ticket/reply.
- View/list own tickets: end-user sees only own tickets (subject, status, last-updated), most-recent first, paginated at fixed page size; empty state invites raising a ticket.
- Ticket detail with threaded history: shows subject, description, status, attachments, ordered message thread with author/timestamp; end-user denied access to tickets they did not raise.
- Agent views and filters tickets: queue shows all tickets (subject, requester, status, last-updated); filterable by status.
- Agent replies: non-empty reply appended with agent identity/timestamp, visible to end-user; triggers SendGrid email.
- Agent changes status: Open/In Progress/Resolved/Closed; updates shown status and last-updated time; no email sent for status changes.
- Email on agent reply: SendGrid emails the end-user referencing the ticket, for agent-reply events only.

### REQ-FEAT-003 · approved · source: requirements:feature:Ticket search

End-users can search their own tickets by keyword with typo-tolerant matching, scoped strictly to their own tickets.

Search returns matching tickets scoped only to the searching user's own tickets; typo-tolerant matching still returns results for a mistyped word; no matches show an empty-state message and never reveal other users' tickets.

### REQ-FEAT-004 · approved · source: requirements:feature:Dashboard

A ticket-count dashboard broken down by status, scoped by role, served from cache for performance.

End-user sees counts of own tickets; agent/admin sees counts of all tickets. Counts served from cache within the cache window and recomputed after expiry or when tickets change.

### REQ-FEAT-005 · approved · source: requirements:feature:AI assistant

A Pro-gated AI assistant answers questions from Ready documents via Anthropic, shows its source passage, and declines when no relevant source exists.

- Ask the assistant: Pro end-user, agent or admin asks a question; answered from relevant passages retrieved over Ready documents only, passed to Anthropic.
- Show source passage: answer displayed alongside the source document and passage used.
- Decline when no source found: when no sufficiently relevant passage exists, assistant states it cannot answer and shows no fabricated source.
- Gate behind Pro: Free end-users blocked and shown an upgrade-to-Pro prompt; agents/admins and Pro end-users have access.

### REQ-FEAT-006 · approved · source: requirements:feature:Document management

Admins upload PDF/DOCX help documents to S3, processed asynchronously via a queue with embeddings generated locally and stored in pgvector.

- Upload: admin uploads PDF/DOCX within size limit; stored in S3; document record created as Processing and appears in list; non-PDF/DOCX rejected with a message of allowed types.
- Process with status: background queue processing shows Processing, then Ready when embeddings generated, or Failed if unparsable; failed documents show retry/remove options.
- Generate/store embeddings: text extracted and chunked, embeddings generated by the locally-hosted model, stored in pgvector linked to document and source passage; document becomes Ready once stored.
- View/manage documents: admin sees name, upload time, status; deleting a document removes its record, stored file and embeddings so it is no longer used by the assistant.

### REQ-FEAT-007 · approved · source: requirements:feature:Plans & billing

Free and Pro plans with Stripe Checkout (test mode) upgrade flow; Pro unlocks the AI assistant.

Free end-user sees they are on Free, that Pro unlocks the assistant, and an upgrade action; Pro end-user sees Pro status and assistant availability. Upgrade starts a Stripe Checkout session in test mode; confirmed successful payment sets account to Pro and enables the assistant; cancel or failure keeps the account on Free with a message that the upgrade did not complete.

### REQ-FEAT-008 · approved · source: requirements:feature:APIs & documentation

Role-mirrored REST APIs for tickets and users, plus setup and usage documentation covering dependencies, credentials and everyday workflows.

- Ticket REST API: create/list/read tickets and post replies; end-user listing returns only own tickets; agent can access all tickets and trigger reply email; missing/invalid/insufficient credentials rejected as unauthorized/forbidden.
- User REST API: admin can list users (email, role, active status) and change role or deactivate, reflected in later requests; non-admin or invalid auth rejected as forbidden/unauthorized.
- Setup documentation: covers required dependencies (PostgreSQL with pgvector, Redis, Meilisearch, S3, locally-hosted embedding model) and required credentials, using angle-bracket placeholders such as <your-api-key>; following steps on a clean environment lets an operator start the app, sign up and log in.
- Usage documentation: explains raising/tracking tickets, agent reply and status handling, admin document upload and states, the Pro-gated AI assistant, and upgrading via Stripe Checkout test mode.

### NFR-001 · approved · source: requirements:NFR-001

[security] Passwords must be stored only as a one-way hash, never in plain text.

User passwords are stored only as a one-way hash and are never stored or shown in plain text.

### NFR-002 · approved · source: requirements:NFR-002

[security] Sessions must end on logout, inactivity timeout, and account deactivation.

A signed-in session ends immediately on logout, expires after a configured period of inactivity, and stops granting access as soon as an admin deactivates the account.

### NFR-003 · approved · source: requirements:NFR-003

[security] Login failures must not reveal whether an email address has an account.

A failed login shows a generic invalid-credentials message that does not reveal whether an email address has an account.

### NFR-004 · approved · source: requirements:NFR-004

[security] Every page and endpoint requires authentication and role-appropriate authorization.

Every page and API endpoint is reachable only by authenticated users, and each action is permitted only for roles allowed to perform it; unauthorized or unauthenticated requests are denied and sent to log in.

### NFR-005 · approved · source: requirements:NFR-005

[privacy] Ticket content, which may contain customer PII, is visible only to its owner and staff.

Ticket content is visible only to the end-user who raised the ticket and to agents and admins; an end-user cannot view or search tickets they did not raise.

### NFR-006 · approved · source: requirements:NFR-006

[privacy] Document text must be embedded by a locally-hosted model only, never sent to an external embedding service.

Document text is turned into embeddings by a locally-hosted model on the company's own server and is never sent to an external embedding service.

### NFR-007 · approved · source: requirements:NFR-007

[security] Ticket data and uploaded help documents must be encrypted in transit and at rest.

Ticket content and uploaded help documents are protected with encryption in transit and at rest.

### NFR-008 · approved · source: requirements:NFR-008

[compliance] All card data is handled entirely by Stripe; the app never collects or stores it.

All payment card details are collected and handled entirely by Stripe Checkout and are never collected or stored by the application itself.

### NFR-009 · approved · source: requirements:NFR-009

[availability] An agent reply must survive email delivery failure rather than being lost.

If SendGrid is unavailable or returns an error when notifying an end-user of an agent reply, the reply stays saved and visible in the thread and the failure is recorded for follow-up rather than being lost.

### NFR-010 · approved · source: requirements:NFR-010

[performance] Dashboard ticket counts are served from Redis cache within a cache window.

Ticket counts on the dashboard are served from the Redis cache when viewed again within the cache window, and are recomputed only after the cache expires or when tickets change.

### NFR-011 · approved · source: requirements:NFR-011

[performance] Document uploads are processed in the background so the admin is not blocked.

Uploaded documents are processed in the background through a queue so the admin is not blocked, with each document showing Processing until it becomes Ready or Failed.

### NFR-012 · approved · source: requirements:NFR-012

[security] The REST API runs on a separate address and authenticates each request independently of web session cookies.

The web app and the REST API run on different web addresses, and the API authenticates each request with token or credential-based authentication that mirrors the web app's role permissions rather than relying on cross-site session cookies.

### NFR-013 · approved · source: requirements:NFR-013

[scalability] (accepted risk) Target scale is a few hundred end-users; load testing is explicitly out of scope.

The application targets a small scale of up to a few hundred end-users, and load testing for many concurrent searches or very large data volumes is out of scope at this scale.

### NFR-014 · approved · source: requirements:NFR-014

[compliance] (accepted risk) No industry-specific compliance regime (e.g. HIPAA, PCI) is addressed; only standard protections apply.

No industry-specific compliance regime such as HIPAA or PCI is addressed; only standard protections (encryption, role-based access and authenticated access) apply as the domain is general.

### NFR-015 · approved · source: requirements:NFR-015

[compatibility] (accepted risk) Delivered as a web application only; no native mobile or desktop app.

The product is delivered as a web application only; no native mobile or desktop app is provided.

### NFR-016 · approved · source: requirements:NFR-016

[privacy] (accepted risk) Single-tenant design with no per-company data isolation.

The help desk serves a single company as one tenant, so there is no per-company data isolation between organizations.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v1  
**Delivery scope:** lightweight  
**Approved:** 2026-12-29

**Capabilities in scope:** Email and password sign-up and login, Raise a support ticket with subject and description, View and list your own tickets, Ticket detail view with status and threaded message history, Ticket count dashboard, Ticket and user REST APIs, Basic setup and usage documentation, Standard ticket statuses (Open / In Progress / Resolved / Closed), Optional file attachments on a ticket

**Approved technology stack:**

| Layer | Choice | Rationale |
|---|---|---|
| backend | FastAPI | Your backend's real work is coordinating AI and documents: receive an upload, queue it, run a local embedding model, store vectors in pgvector, retrieve passages and call Anthropic. That whole ecosystem -- embedding models, vector search, AI SDKs -- is strongest in Python, and FastAPI gives you clean, well-documented ticket/agent/admin APIs on top of it. It is the platform default and fits a few-hundred-user scale comfortably. |
| cloud | AWS | You already chose Amazon S3 to hold uploaded PDFs and DOCX files, so hosting the app on AWS keeps your files, database and application in one account with one bill and one set of security controls -- simplest for a single-company tool with PII in tickets and documents. It also scales far past your few-hundred-user need without any replatforming. |
| database | PostgreSQL | You store related, structured data -- users, roles, tickets, threaded replies, plan status, document records -- which is exactly relational work, and PostgreSQL also holds your document embeddings through pgvector in the same database. That means tickets and the AI's search index live in one place you back up once, instead of running a separate vector database for a few hundred users. |
| frontend | React | Your product is a web-only app with several distinct, interactive screens -- a ticket inbox agents filter and reply in, a threaded conversation view, an admin document-upload area with live Processing/Ready/Failed states, and a chat-style AI assistant. React handles these live-updating views well and is the platform default for this kind of interface, so you get a responsive end-user, agent and admin experience without reinventing the basics. |
<!-- sdlc:auto:end summary -->

<!-- sdlc:auto:start epics -->
## EPIC-001: Accounts, Roles and Access Control

Email-and-password sign-up and login for a single-company help desk with three roles: end-user, support agent, admin. Authenticated access only, with role-based access control. Admins additionally manage users. Session security is stated as checkable outcomes (sessions expire, signing out or deactivation ends sessions, passwords stored hashed); the mechanism is not prescribed. Assumption: single tenant / one organization, no per-company data isolation. Assumption: no industry-specific compliance regime (e.g. HIPAA, PCI) applies; standard protections (encryption in transit/at rest, RBAC, authenticated access) are assumed.

### US-001: Sign up with email and password

**Priority:** critical

> As a prospective end-user, I want to create an account with my email address and a password, so that I can access the help desk and raise support tickets.

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | I am on the sign-up page and no account exists for my email | I submit a valid email and a password that meets the stated minimum length | my account is created with the end-user role and on the Free plan, and I am signed in |
| AC-002 | I am on the sign-up page | I submit an email that already has an account | the account is not created and I see a message that the email is already registered |
| AC-003 | an account has just been created | the password is stored | it is stored as a one-way hash and never stored or displayed in plain text |

### US-002: Log in to my account

**Priority:** critical

> As a registered user, I want to log in with my email and password, so that I can access the features allowed for my role.

| ID | Given | When | Then |
|---|---|---|---|
| AC-004 | I have an active account | I submit my correct email and password | I am authenticated and taken to my dashboard |
| AC-005 | I have an account | I submit an incorrect password | I am not authenticated and I see a generic invalid-credentials message that does not reveal whether the email exists |
| AC-006 | my account has been deactivated by an admin | I submit my correct email and password | I am not authenticated and I am told my account is not active |

### US-003: Log out and session expiry

**Priority:** high

> As a signed-in user, I want my session to end when I log out and to expire after a period of inactivity, so that my account cannot be used by someone else after I finish.

| ID | Given | When | Then |
|---|---|---|---|
| AC-007 | I am signed in | I choose to log out | my session is ended and I must log in again to access any authenticated page |
| AC-008 | I am signed in and have been inactive beyond the configured session lifetime | I next make a request | my session is treated as expired and I am required to log in again |

### US-004: Restrict features by role

**Priority:** critical

> As a the system, I want to allow each action only for roles permitted to perform it, so that users cannot access data or actions outside their role.

| ID | Given | When | Then |
|---|---|---|---|
| AC-009 | I am an end-user | I attempt to open an agent-only or admin-only page or API endpoint | access is denied and I am not shown the protected data |
| AC-010 | I am a support agent | I attempt an admin-only action such as managing users or uploading documents | access is denied |
| AC-011 | any user is not authenticated | they request a protected page or API endpoint | access is denied and they are directed to log in |

### US-005: Admin manages users

**Priority:** high

> As a admin, I want to view the list of users and change their role or deactivate them, so that I can control who has agent, admin or end-user access.

| ID | Given | When | Then |
|---|---|---|---|
| AC-012 | I am an admin on the user management page | I view the list | I see each user's email, role and active status |
| AC-013 | I am an admin viewing a user | I change their role (end-user, agent or admin) and save | the user's permissions reflect the new role on their next request |
| AC-014 | I am an admin viewing an active user | I deactivate that user | the user can no longer log in and their existing sessions no longer grant access |

## EPIC-002: Support Tickets

End-users raise tickets with a subject, description and optional file attachments. Tickets have a status and a threaded user-agent reply history. Agents view, filter and reply to tickets and change status; when an agent replies, the end-user is emailed via SendGrid. Assumption: standard ticket statuses Open / In Progress / Resolved / Closed; exact fields and statuses not formally confirmed. Assumption: email notifications cover agent-reply events only; other notification types (ticket created, status change) are not in v1. Ticket content may contain PII and is accessible only to authenticated, authorized users.

### US-006: Raise a support ticket

**Priority:** critical

> As a end-user, I want to create a ticket with a subject and description, so that a support agent can help me with my issue.

| ID | Given | When | Then |
|---|---|---|---|
| AC-015 | I am a signed-in end-user | I submit a ticket with a non-empty subject and description | the ticket is created with status Open, linked to me, with a creation timestamp |
| AC-016 | I am creating a ticket | I submit it with an empty subject or empty description | the ticket is not created and I see a validation message |

### US-007: Attach files to a ticket

**Priority:** medium

> As a end-user, I want to optionally attach one or more files when raising a ticket or posting a reply, so that I can share screenshots or documents that explain my issue.

| ID | Given | When | Then |
|---|---|---|---|
| AC-017 | I am creating a ticket or posting a reply | I add one or more files of an allowed type and within the allowed size | the files are stored and appear as downloadable attachments on the ticket |
| AC-018 | I attempt to attach a file of a disallowed type or over the size limit | I submit | the attachment is rejected with a message explaining the limit and the ticket or reply is not blocked from being saved without it |
| AC-019 | a ticket has an attachment | an authorized user opens the ticket | they can download the attachment |

### US-008: View and list my own tickets

**Priority:** high

> As a end-user, I want to see a list of the tickets I have raised, so that I can track their status and find them again.

| ID | Given | When | Then |
|---|---|---|---|
| AC-020 | I am a signed-in end-user with existing tickets | I open my tickets list | I see only my own tickets showing subject, status and last-updated time, most recently updated first |
| AC-021 | I am a signed-in end-user with no tickets | I open my tickets list | I see an empty-state message inviting me to raise a ticket |
| AC-022 | a list has more items than fit on one page | I view it | it is paginated at a fixed page size |

### US-009: View ticket detail with status and threaded history

**Priority:** high

> As a user with access to a ticket, I want to open a ticket and see its status and the full threaded message history, so that I can follow the conversation between the end-user and agents.

| ID | Given | When | Then |
|---|---|---|---|
| AC-023 | I am the end-user who raised a ticket, or an agent or admin | I open that ticket | I see its subject, description, current status, attachments and the ordered thread of messages with author and timestamp |
| AC-024 | I am an end-user | I attempt to open a ticket I did not raise | access is denied |

### US-010: Agent views and filters tickets

**Priority:** high

> As a support agent, I want to view all tickets and filter them by status, so that I can work through the queue efficiently.

| ID | Given | When | Then |
|---|---|---|---|
| AC-025 | I am a signed-in agent | I open the ticket queue | I see all tickets with subject, requester, status and last-updated time |
| AC-026 | I am viewing the ticket queue | I filter by a status such as Open or In Progress | only tickets with that status are shown |

### US-011: Agent replies to a ticket

**Priority:** critical

> As a support agent, I want to post a reply on a ticket, so that the end-user receives my response in the thread.

| ID | Given | When | Then |
|---|---|---|---|
| AC-027 | I am an agent viewing a ticket | I post a non-empty reply | the reply is appended to the thread with my identity and a timestamp and is visible to the end-user |
| AC-028 | an agent has posted a reply on a ticket | the reply is saved | a notification email to the ticket's end-user is triggered via SendGrid |

### US-012: Agent changes ticket status

**Priority:** high

> As a support agent, I want to change a ticket's status, so that the ticket reflects its progress through the lifecycle.

| ID | Given | When | Then |
|---|---|---|---|
| AC-029 | I am an agent viewing a ticket | I change the status to Open, In Progress, Resolved or Closed and save | the ticket shows the new status and its last-updated time changes |
| AC-030 | the status has changed | the end-user views the ticket | they see the current status (assumption: no email is sent for status changes in v1, only for agent replies) |

### US-013: Notify end-user by email when an agent replies

**Priority:** high

> As a end-user, I want to receive an email when an agent replies to my ticket, so that I know a response is waiting without having to keep checking.

| ID | Given | When | Then |
|---|---|---|---|
| AC-031 | an agent posts a reply on my ticket | the reply is saved | SendGrid is asked to send an email to my account email referencing the ticket |
| AC-032 | SendGrid is unavailable or returns an error | the email send fails | the reply remains saved and visible in the thread and the failure is recorded for follow-up rather than losing the reply |

## EPIC-003: Ticket Search

End-users search their own tickets by keyword with typo tolerance, powered by Meilisearch. Assumption: load testing (many concurrent searches, very large volumes) is out of scope at this small scale.

### US-014: Search my tickets by keyword with typo tolerance

**Priority:** medium

> As a end-user, I want to search my tickets by keyword and still get results when I mistype, so that I can quickly find a past ticket.

| ID | Given | When | Then |
|---|---|---|---|
| AC-033 | I am a signed-in end-user with tickets | I search for a keyword that appears in one of my tickets | matching tickets are returned, scoped to only my own tickets |
| AC-034 | I am searching my tickets | I enter a keyword with a minor typo | tickets matching the intended term are still returned via typo-tolerant matching |
| AC-035 | I search for a term that matches none of my tickets | results are returned | I see an empty-state message and no other users' tickets |

## EPIC-004: Dashboard

A dashboard shows ticket counts for the signed-in user's role, with counts cached in Redis to avoid recomputation on every view.

### US-015: View ticket count dashboard

**Priority:** medium

> As a signed-in user, I want to see counts of tickets by status on a dashboard, so that I get an at-a-glance view of ticket activity.

| ID | Given | When | Then |
|---|---|---|---|
| AC-036 | I am a signed-in end-user | I open my dashboard | I see counts of my tickets broken down by status |
| AC-037 | I am a signed-in agent or admin | I open the dashboard | I see counts of all tickets broken down by status |
| AC-038 | ticket counts have been computed recently | I reload the dashboard within the cache window | the counts are served from the Redis cache, and after the cache expires or tickets change they are recomputed |

## EPIC-005: Help Document Management and Ingestion

Admins upload help documents (PDF, DOCX) stored in Amazon S3. Each upload is processed asynchronously via a Redis queue and shows Processing / Ready / Failed. A locally-hosted embedding model generates embeddings stored in pgvector (assumption: no external embedding API). Documents may contain internal company information and are admin-managed. Requires AWS/S3 credentials.

### US-016: Admin uploads a help document

**Priority:** high

> As a admin, I want to upload a PDF or DOCX help document, so that it can be used by the AI assistant to answer questions.

| ID | Given | When | Then |
|---|---|---|---|
| AC-039 | I am an admin on the documents page | I upload a PDF or DOCX file within the allowed size | the file is stored in Amazon S3, a document record is created with status Processing, and it appears in the document list |
| AC-040 | I attempt to upload a file that is not PDF or DOCX | I submit | the upload is rejected with a message stating the allowed types |

### US-017: Process uploads asynchronously with status

**Priority:** high

> As a admin, I want each uploaded document to be processed in the background and show its state, so that I know whether a document is ready to be used by the assistant.

| ID | Given | When | Then |
|---|---|---|---|
| AC-041 | a document has been uploaded | processing is queued on the Redis job queue | the document shows status Processing until processing completes |
| AC-042 | processing completes successfully with embeddings generated | I view the document list | the document shows status Ready |
| AC-043 | processing fails (e.g. the file cannot be parsed) | I view the document list | the document shows status Failed with an indication that it can be retried or removed |

### US-018: Generate and store document embeddings locally

**Priority:** high

> As a the system, I want to create embeddings for a document's text using the locally-hosted model and store them in pgvector, so that the AI assistant can retrieve relevant passages by similarity.

| ID | Given | When | Then |
|---|---|---|---|
| AC-044 | a document is being processed | its text is extracted and chunked | embeddings are generated by the locally-hosted model (no external embedding API) and stored in pgvector linked to the document and source passage |
| AC-045 | embeddings have been stored for a document | processing finishes | the document becomes Ready and its passages are available for retrieval |

### US-019: Admin views and manages documents

**Priority:** medium

> As a admin, I want to see the list of uploaded documents with their status and remove documents, so that I can keep the help content accurate.

| ID | Given | When | Then |
|---|---|---|---|
| AC-046 | I am an admin | I open the documents list | I see each document's name, upload time and status (Processing / Ready / Failed) |
| AC-047 | I am an admin viewing a document | I delete it | the document, its stored file and its embeddings are removed and it is no longer used by the assistant |

## EPIC-006: AI Document Assistant

An AI assistant answers questions using pgvector similarity retrieval over Ready documents, with the retrieved context passed to Anthropic; it displays the source passage for each answer and declines when no relevant source is found. The assistant is the Pro-gated feature for end-users; agents and admins have access as part of their role. Requires ANTHROPIC_API_KEY. The assistant supplements but does not replace human agents.

### US-020: Pro user asks the AI assistant a question

**Priority:** high

> As a Pro end-user (or an agent/admin), I want to ask the assistant a question answered from the help documents, so that I can get an immediate answer without waiting for an agent.

| ID | Given | When | Then |
|---|---|---|---|
| AC-048 | I am a Pro end-user or an agent/admin | I ask a question that matches content in Ready documents | relevant passages are retrieved from pgvector over Ready documents only, passed to Anthropic, and I receive an answer |
| AC-049 | a document is not in Ready state | I ask a question | its content is not used in retrieval |

### US-021: Show the source passage for an answer

**Priority:** high

> As a user of the assistant, I want to see which document and passage an answer came from, so that I can verify and trust the answer.

| ID | Given | When | Then |
|---|---|---|---|
| AC-050 | the assistant produces an answer from retrieved context | the answer is displayed | the source document and the passage used are shown alongside the answer |

### US-022: Decline when no relevant source is found

**Priority:** high

> As a user of the assistant, I want the assistant to say it cannot answer when no relevant document passage is found, so that I am not given an unsupported or invented answer.

| ID | Given | When | Then |
|---|---|---|---|
| AC-051 | I ask a question with no sufficiently relevant passage in any Ready document | retrieval returns no relevant source | the assistant responds that it cannot answer from the available documents and shows no fabricated source |

### US-023: Gate the assistant behind the Pro plan

**Priority:** high

> As a the system, I want to allow the assistant only to Pro end-users and to agents/admins, so that the paid feature is enforced.

| ID | Given | When | Then |
|---|---|---|---|
| AC-052 | I am a Free end-user | I try to use the AI assistant | access is blocked and I am shown an upgrade-to-Pro prompt |
| AC-053 | I am a Pro end-user, an agent or an admin | I open the assistant | I can ask questions |

## EPIC-007: Plans and Monetization

Two-tier self-serve subscription: Free and Pro, with upgrade via Stripe Checkout in test mode. Pro gates the AI assistant only; tickets, agent replies and search are available on Free. Assumption: no usage metering, annual billing, refunds or multiple currencies in v1. Card data is handled entirely by Stripe and never stored by the app. Requires Stripe keys.

### US-024: View my plan and upgrade option

**Priority:** medium

> As a Free end-user, I want to see that I am on the Free plan and what Pro adds, so that I can decide whether to upgrade.

| ID | Given | When | Then |
|---|---|---|---|
| AC-054 | I am a Free end-user | I view the plan or billing page | I see I am on Free and that Pro unlocks the AI assistant, with an upgrade action |
| AC-055 | I am already a Pro end-user | I view the plan page | I see that I am on Pro and the AI assistant is available to me |

### US-025: Upgrade to Pro via Stripe Checkout

**Priority:** high

> As a Free end-user, I want to upgrade to Pro through Stripe Checkout in test mode, so that I can use the AI assistant.

| ID | Given | When | Then |
|---|---|---|---|
| AC-056 | I am a Free end-user | I start the upgrade | I am taken to a Stripe Checkout (test mode) session and no card details are collected or stored by the app itself |
| AC-057 | I complete payment successfully in Stripe Checkout | the successful outcome is confirmed back to the app | my account is set to Pro and the AI assistant becomes available |
| AC-058 | I cancel or fail payment in Stripe Checkout | I return to the app | my account remains on Free and I am told the upgrade did not complete |

## EPIC-008: Ticket and User REST APIs

REST APIs for tickets and users, authenticated and role-aware, mirroring the web application's permissions. The web pages and the API run on different web addresses; authentication is token/credential-based rather than relying on cross-site session cookies.

### US-026: Ticket REST API

**Priority:** medium

> As a API consumer acting for an authenticated user, I want to create, list and read tickets and post replies via REST, so that ticket workflows can be driven programmatically.

| ID | Given | When | Then |
|---|---|---|---|
| AC-059 | I present valid authentication for an end-user | I call the API to create a ticket and to list tickets | the ticket is created and listing returns only that user's tickets, matching the web app's permissions |
| AC-060 | I present valid authentication for an agent | I call the API to list tickets, read a ticket and post a reply | I can access all tickets and posting a reply triggers the SendGrid notification as on the web |
| AC-061 | I present no or invalid authentication, or credentials lacking the required role | I call a ticket endpoint | the request is rejected with an appropriate unauthorized or forbidden error |

### US-027: User REST API

**Priority:** low

> As a admin API consumer, I want to list users and update role or active status via REST, so that user administration can be done programmatically.

| ID | Given | When | Then |
|---|---|---|---|
| AC-062 | I present valid admin authentication | I call the API to list users | I receive users with their email, role and active status |
| AC-063 | I present valid admin authentication | I call the API to change a user's role or deactivate them | the change is applied and reflected in subsequent requests |
| AC-064 | I present non-admin or invalid authentication | I call a user endpoint | the request is rejected with a forbidden or unauthorized error |

## EPIC-009: Setup and Usage Documentation

Basic documentation to set up and operate the application, covering required credentials and everyday usage. Required credentials include ANTHROPIC_API_KEY, SENDGRID_API_KEY, Stripe keys and AWS/S3 credentials. All example secrets must use angle-bracket placeholders, never real-looking values.

### US-028: Setup documentation

**Priority:** medium

> As a developer or operator setting up the app, I want documentation covering required services and credentials, so that I can configure and run the application.

| ID | Given | When | Then |
|---|---|---|---|
| AC-065 | I am following the setup documentation | I reach the configuration section | it lists the required dependencies (PostgreSQL with pgvector, Redis, Meilisearch, S3, locally-hosted embedding model) and the required credentials (ANTHROPIC_API_KEY, SENDGRID_API_KEY, Stripe keys, AWS/S3 credentials) using placeholders such as <your-api-key> |
| AC-066 | I follow the documented steps on a clean environment | I complete them | the application starts and I can sign up and log in |

### US-029: Usage documentation

**Priority:** low

> As a user or admin of the app, I want documentation on everyday tasks, so that I can use the help desk, documents and assistant correctly.

| ID | Given | When | Then |
|---|---|---|---|
| AC-067 | I read the usage documentation | I look for core workflows | it explains raising and tracking tickets, agent reply and status handling, admin document upload and states, the Pro-gated AI assistant, and upgrading via Stripe Checkout (test mode) |
<!-- sdlc:auto:end epics -->
