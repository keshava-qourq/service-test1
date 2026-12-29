# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Email-and-password sign-up and login for a single-company help desk with three roles (end-user, agent, admin), authenticated access only with RBAC, plus admin user management.

Session security stated as checkable outcomes (sessions expire, logout/deactivation ends sessions, passwords hashed); mechanism not prescribed. Assumptions: single tenant, no per-company isolation; no industry-specific compliance regime, only standard protections (encryption, RBAC, authenticated access).

**Related:** US-001, US-002, US-003, US-004, US-005

### EPIC-002 · approved · source: planning:EPIC-002

End-users raise tickets with subject, description and optional attachments; tickets carry status and a threaded user-agent history; agents view, filter, reply to and change status of tickets, with SendGrid email on reply.

Assumptions: standard statuses Open/In Progress/Resolved/Closed (exact fields/statuses not formally confirmed); email notifications cover agent-reply events only (no ticket-created or status-change emails in v1). Ticket content may contain PII and is accessible only to authenticated, authorized users.

**Related:** US-006, US-007, US-008, US-009, US-010, US-011, US-012, US-013

### EPIC-003 · approved · source: planning:EPIC-003

End-users search their own tickets by keyword with typo tolerance, powered by Meilisearch.

Assumption: load testing (many concurrent searches, very large volumes) is out of scope at this small scale.

**Related:** US-014

### EPIC-004 · approved · source: planning:EPIC-004

A dashboard shows ticket counts for the signed-in user's role, cached in Redis to avoid recomputation on every view.

**Related:** US-015

### EPIC-005 · approved · source: planning:EPIC-005

Admins upload PDF/DOCX help documents stored in S3; each upload is processed asynchronously via a Redis queue (Processing/Ready/Failed), with a locally-hosted model generating embeddings stored in pgvector.

Assumption: no external embedding API. Documents may contain internal company information and are admin-managed. Requires AWS/S3 credentials.

**Related:** US-016, US-017, US-018, US-019

### EPIC-006 · approved · source: planning:EPIC-006

An AI assistant answers questions via pgvector similarity retrieval over Ready documents passed to Anthropic, shows the source passage, and declines when no relevant source is found; Pro-gated for end-users.

Agents and admins have access as part of their role. Requires ANTHROPIC_API_KEY. The assistant supplements but does not replace human agents.

**Related:** US-020, US-021, US-022, US-023

### EPIC-007 · approved · source: planning:EPIC-007

Two-tier self-serve subscription (Free/Pro) with upgrade via Stripe Checkout in test mode; Pro gates the AI assistant only.

Assumption: no usage metering, annual billing, refunds or multiple currencies in v1. Card data handled entirely by Stripe and never stored by the app. Requires Stripe keys.

**Related:** US-024, US-025

### EPIC-008 · approved · source: planning:EPIC-008

REST APIs for tickets and users, authenticated and role-aware, mirroring the web application's permissions on a separate origin.

Authentication is token/credential-based rather than relying on cross-site session cookies.

**Related:** US-026, US-027

### EPIC-009 · approved · source: planning:EPIC-009

Basic documentation to set up and operate the application, covering required credentials and everyday usage.

Required credentials include ANTHROPIC_API_KEY, SENDGRID_API_KEY, Stripe keys and AWS/S3 credentials. All example secrets must use angle-bracket placeholders, never real-looking values.

**Related:** US-028, US-029

### SPRINT-1 · approved · source: plan:Sprint 1

Sprint 1 goal: EPIC-001 Accounts, Roles and Access Control. Capacity 30 points.

Items: US-001 Sign up with email and password (3 pts, backend-agent); US-002 Log in to my account (2 pts, backend-agent); US-004 Restrict features by role (5 pts, security-agent); US-003 Log out and session expiry (3 pts, backend-agent); US-005 Admin manages users (5 pts, backend-agent).

**Related:** EPIC-001, US-001, US-002, US-003, US-004, US-005

### SPRINT-2 · approved · source: plan:Sprint 2

Sprint 2 goal: EPIC-002 Support Tickets. Capacity 30 points.

Items: US-006 Raise a support ticket (3 pts, backend-agent); US-008 View and list my own tickets (3 pts, frontend-agent); US-009 Ticket detail with threaded history (5 pts, frontend-agent); US-011 Agent replies to a ticket (5 pts, backend-agent); US-010 Agent views and filters tickets (3 pts, frontend-agent); US-012 Agent changes ticket status (3 pts, backend-agent); US-007 Attach files to a ticket (5 pts, integration-agent); US-013 Notify end-user by email on agent reply (3 pts, integration-agent).

**Related:** EPIC-002, US-006, US-007, US-008, US-009, US-010, US-011, US-012, US-013

### SPRINT-3 · approved · source: plan:Sprint 3

Sprint 3 goal: EPIC-003 Ticket Search + EPIC-004 Dashboard + EPIC-005 Help Document Management and Ingestion. Capacity 30 points.

Items: US-016 Admin uploads a help document (3 pts, integration-agent); US-017 Process uploads asynchronously with status (5 pts, backend-agent); US-018 Generate and store document embeddings locally (8 pts, backend-agent) with tasks US-018-T1 Extract and chunk document text, US-018-T2 Integrate local embedding model, US-018-T3 Store embeddings in pgvector (all backend-agent); US-014 Search my tickets by keyword with typo tolerance (5 pts, integration-agent); US-015 View ticket count dashboard (3 pts, backend-agent); US-019 Admin views and manages documents (3 pts, frontend-agent).

**Related:** EPIC-003, EPIC-004, EPIC-005, US-016, US-017, US-018, US-018-T1, US-018-T2, US-018-T3, US-014, US-015, US-019

### SPRINT-4 · approved · source: plan:Sprint 4

Sprint 4 goal: EPIC-007 Plans and Monetization + EPIC-006 AI Document Assistant. Capacity 30 points.

Items: US-020 Pro user asks the AI assistant a question (8 pts, integration-agent) with tasks US-020-T1 pgvector similarity retrieval, US-020-T2 Anthropic API integration (integration-agent), US-020-T3 assistant ask endpoint (backend-agent); US-021 Show the source passage (2 pts, frontend-agent); US-022 Decline when no relevant source found (3 pts, backend-agent); US-025 Upgrade to Pro via Stripe Checkout (5 pts, integration-agent); US-023 Gate the assistant behind Pro (3 pts, backend-agent); US-024 View my plan and upgrade option (2 pts, frontend-agent).

**Related:** EPIC-006, EPIC-007, US-020, US-020-T1, US-020-T2, US-020-T3, US-021, US-022, US-023, US-024, US-025

### SPRINT-5 · approved · source: plan:Sprint 5

Sprint 5 goal: EPIC-008 Ticket and User REST APIs + EPIC-009 Setup and Usage Documentation. Capacity 30 points.

Items: US-026 Ticket REST API (5 pts, backend-agent); US-028 Setup documentation (3 pts, devops-agent); US-027 User REST API (3 pts, backend-agent); US-029 Usage documentation (2 pts, devops-agent).

**Related:** EPIC-008, EPIC-009, US-026, US-027, US-028, US-029
<!-- sdlc:auto:end narrative -->
