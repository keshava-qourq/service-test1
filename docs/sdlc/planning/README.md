# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Email/password sign-up and login for a single-company help desk with three roles (end-user, agent, admin), authenticated and role-restricted access, and admin user management.

Session security stated as checkable outcomes (expiry, logout/deactivation end sessions, hashed passwords); mechanism not prescribed. Assumes single tenant/one organization, no per-company data isolation, and no industry-specific compliance regime — only standard protections (encryption in transit/at rest, RBAC, authenticated access) assumed.

**Related:** US-001, US-002, US-003, US-004, US-005

### EPIC-002 · approved · source: planning:EPIC-002

End-users raise tickets with subject, description and optional attachments; tickets carry a status and threaded history; agents queue, filter, reply and change status, with email notification on reply.

Assumes standard statuses Open/In Progress/Resolved/Closed (exact fields/statuses not formally confirmed) and that email notifications cover agent-reply events only in v1 (not creation or status-change events). Ticket content may contain PII and is restricted to authenticated, authorized users.

**Related:** US-006, US-007, US-008, US-009, US-010, US-011, US-012, US-013

### EPIC-003 · approved · source: planning:EPIC-003

End-users search their own tickets by keyword with typo tolerance, powered by Meilisearch.

Assumes load testing (many concurrent searches, very large volumes) is out of scope at this small scale.

**Related:** US-014

### EPIC-004 · approved · source: planning:EPIC-004

A dashboard shows ticket counts for the signed-in user's role, cached in Redis to avoid recomputing on every view.

No further assumptions stated beyond the cache-window recompute behavior.

**Related:** US-015

### EPIC-005 · approved · source: planning:EPIC-005

Admins upload help documents (PDF, DOCX) stored in S3; each upload is processed asynchronously via Redis queue, showing Processing/Ready/Failed, with embeddings from a locally-hosted model stored in pgvector.

Documents may contain internal company information and are admin-managed. Assumes no external embedding API is used. Requires AWS/S3 credentials.

**Related:** US-016, US-017, US-018, US-019

### EPIC-006 · approved · source: planning:EPIC-006

An AI assistant answers questions via pgvector similarity retrieval over Ready documents, passed to Anthropic, showing its source passage and declining when no relevant source is found.

The assistant is Pro-gated for end-users; agents and admins have access as part of their role. Requires ANTHROPIC_API_KEY. Explicitly supplements but does not replace human agents.

**Related:** US-020, US-021, US-022, US-023

### EPIC-007 · approved · source: planning:EPIC-007

Two-tier self-serve subscription (Free/Pro) with upgrade via Stripe Checkout in test mode; Pro gates only the AI assistant.

Tickets, agent replies and search remain available on Free. Assumes no usage metering, annual billing, refunds or multiple currencies in v1. Card data handled entirely by Stripe, never stored by the app. Requires Stripe keys.

**Related:** US-024, US-025

### EPIC-008 · approved · source: planning:EPIC-008

REST APIs for tickets and users, authenticated and role-aware, mirroring the web app's permissions.

Web pages and the API run on different web addresses; authentication is token/credential-based rather than relying on cross-site session cookies.

**Related:** US-026, US-027

### EPIC-009 · approved · source: planning:EPIC-009

Basic documentation to set up and operate the application, covering required credentials and everyday usage.

Required credentials include ANTHROPIC_API_KEY, SENDGRID_API_KEY, Stripe keys and AWS/S3 credentials. All example secrets must use angle-bracket placeholders, never real-looking values.

**Related:** US-028, US-029

### SPRINT-1 · approved · source: planning:Sprint 1

Sprint 1 targets EPIC-001 (Accounts, Roles and Access Control), capacity 30 points.

Planned items: US-001 Sign up (3, backend-agent), US-002 Log in (2, backend-agent), US-003 Log out and session expiry (3, backend-agent), US-004 Restrict features by role (5, security-agent), US-005 Admin manages users (5, backend-agent). Total planned: 18 of 30 points capacity.

**Related:** EPIC-001, US-001, US-002, US-003, US-004, US-005

### SPRINT-2 · approved · source: planning:Sprint 2

Sprint 2 targets EPIC-002 (Support Tickets), capacity 30 points.

Planned items: US-006 Raise a ticket (3, backend-agent), US-008 View/list own tickets (3, frontend-agent), US-009 Ticket detail with threaded history (5, frontend-agent), US-011 Agent replies (5, backend-agent), US-010 Agent views/filters tickets (3, frontend-agent), US-012 Agent changes status (3, backend-agent), US-007 Attach files (5, integration-agent), US-013 Notify end-user by email (3, integration-agent). Total planned: 30 of 30 points capacity.

**Related:** EPIC-002, US-006, US-007, US-008, US-009, US-010, US-011, US-012, US-013

### SPRINT-3 · approved · source: planning:Sprint 3

Sprint 3 targets EPIC-003 (Ticket Search) + EPIC-004 (Dashboard) + EPIC-005 (Help Document Management and Ingestion), capacity 30 points.

Planned items: US-016 Admin uploads a document (3, integration-agent), US-017 Process uploads asynchronously (5, backend-agent), US-018 Generate and store embeddings (8, backend-agent; tasks: US-018-T1 extract/chunk text, US-018-T2 integrate local embedding model, US-018-T3 store embeddings in pgvector), US-014 Search tickets by keyword (5, integration-agent), US-015 Ticket count dashboard (3, backend-agent), US-019 Admin views/manages documents (3, frontend-agent). Total planned: 27 of 30 points capacity.

**Related:** EPIC-003, EPIC-004, EPIC-005, US-016, US-017, US-018, US-018-T1, US-018-T2, US-018-T3, US-014, US-015, US-019

### SPRINT-4 · approved · source: planning:Sprint 4

Sprint 4 targets EPIC-007 (Plans and Monetization) + EPIC-006 (AI Document Assistant), capacity 30 points.

Planned items: US-020 Ask the AI assistant (8, integration-agent; tasks: US-020-T1 pgvector similarity retrieval, US-020-T2 Anthropic API integration, US-020-T3 assistant ask endpoint), US-021 Show source passage (2, frontend-agent), US-022 Decline when no source found (3, backend-agent), US-025 Upgrade to Pro via Stripe (5, integration-agent), US-023 Gate assistant behind Pro (3, backend-agent), US-024 View plan and upgrade option (2, frontend-agent). Total planned: 23 of 30 points capacity.

**Related:** EPIC-006, EPIC-007, US-020, US-020-T1, US-020-T2, US-020-T3, US-021, US-022, US-023, US-024, US-025

### SPRINT-5 · approved · source: planning:Sprint 5

Sprint 5 targets EPIC-008 (Ticket and User REST APIs) + EPIC-009 (Setup and Usage Documentation), capacity 30 points.

Planned items: US-026 Ticket REST API (5, backend-agent), US-028 Setup documentation (3, devops-agent), US-027 User REST API (3, backend-agent), US-029 Usage documentation (2, devops-agent). Total planned: 13 of 30 points capacity.

**Related:** EPIC-008, EPIC-009, US-026, US-027, US-028, US-029
<!-- sdlc:auto:end narrative -->
