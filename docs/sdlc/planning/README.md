# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Email/password sign-up and login for a single-tenant help desk with three roles (end-user, agent, admin), enforced via RBAC; session security outcomes (expiry, logout, deactivation revokes access, hashed passwords) are required but the mechanism is not prescribed.

Admins additionally manage users (view, change role, deactivate). Assumption: single tenant, no per-company data isolation. Assumption: no industry-specific compliance regime (e.g. HIPAA, PCI) applies; standard protections assumed (encryption in transit/at rest, RBAC, authenticated access).

**Related:** US-001, US-002, US-003, US-004, US-005

### EPIC-002 · approved · source: planning:EPIC-002

End-users raise tickets with subject, description and optional attachments; tickets carry a status and threaded user-agent reply history. Agents view, filter, reply to and change the status of tickets; an agent reply triggers a SendGrid email to the end-user.

Assumption: standard ticket statuses Open / In Progress / Resolved / Closed; exact fields/statuses not formally confirmed. Assumption: email notifications cover agent-reply events only in v1 (not ticket creation or status change). Ticket content may contain PII and is restricted to authenticated, authorized users.

**Related:** US-006, US-007, US-008, US-009, US-010, US-011, US-012, US-013

### EPIC-003 · approved · source: planning:EPIC-003

End-users search their own tickets by keyword with typo-tolerant matching, powered by Meilisearch.

Assumption: load testing (many concurrent searches, very large volumes) is out of scope at this small scale.

**Related:** US-014

### EPIC-004 · approved · source: planning:EPIC-004

A dashboard shows ticket counts by status for the signed-in user's role, with counts cached in Redis to avoid recomputation on every view.

No additional notes provided beyond the cache-refresh behavior captured in the story's acceptance criteria.

**Related:** US-015

### EPIC-005 · approved · source: planning:EPIC-005

Admins upload PDF/DOCX help documents stored in Amazon S3; each upload is processed asynchronously via a Redis job queue and shows Processing / Ready / Failed status. A locally-hosted embedding model generates embeddings stored in pgvector.

Assumption: no external embedding API is used. Documents may contain internal company information and are admin-managed. Requires AWS/S3 credentials.

**Related:** US-016, US-017, US-018, US-019

### EPIC-006 · approved · source: planning:EPIC-006

An AI assistant answers questions using pgvector similarity retrieval over Ready documents, passing retrieved context to Anthropic; it shows the source passage for each answer and declines when no relevant source is found. Gated to Pro end-users, with agents/admins included as part of their role.

Requires ANTHROPIC_API_KEY. Noted as supplementing, not replacing, human agents.

**Related:** US-020, US-021, US-022, US-023

### EPIC-007 · approved · source: planning:EPIC-007

Two-tier self-serve subscription (Free and Pro) with upgrade via Stripe Checkout in test mode. Pro gates only the AI assistant; tickets, agent replies and search remain available on Free.

Assumption: no usage metering, annual billing, refunds or multiple currencies in v1. Card data is handled entirely by Stripe and never stored by the app. Requires Stripe keys.

**Related:** US-024, US-025

### EPIC-008 · approved · source: planning:EPIC-008

REST APIs for tickets and users, authenticated and role-aware, mirroring the web application's permissions.

The web pages and the API run on different web addresses; authentication is token/credential-based rather than relying on cross-site session cookies.

**Related:** US-026, US-027

### EPIC-009 · approved · source: planning:EPIC-009

Basic documentation to set up and operate the application, covering required dependencies, credentials and everyday usage.

Required credentials: ANTHROPIC_API_KEY, SENDGRID_API_KEY, Stripe keys, AWS/S3 credentials. All example secrets must use angle-bracket placeholders (e.g. <your-api-key>), never real-looking values.

**Related:** US-028, US-029

### SPRINT-1 · approved · source: plan:Sprint 1

Sprint 1 targets EPIC-001 (Accounts, Roles and Access Control) with a capacity of 30 points.

Plan v1, approved. Goal: EPIC-001 Accounts, Roles and Access Control. Capacity: 30 points. Assigned item details (stories/tasks, points, roles) are captured in the sprint plan table.

**Related:** EPIC-001

### SPRINT-2 · approved · source: plan:Sprint 2

Sprint 2 targets EPIC-002 (Support Tickets) with a capacity of 30 points.

Plan v1, approved. Goal: EPIC-002 Support Tickets. Capacity: 30 points. Assigned item details are captured in the sprint plan table.

**Related:** EPIC-002

### SPRINT-3 · approved · source: plan:Sprint 3

Sprint 3 targets EPIC-005 (Help Document Management and Ingestion) with a capacity of 30 points.

Plan v1, approved. Goal: EPIC-005 Help Document Management and Ingestion. Capacity: 30 points. Assigned item details are captured in the sprint plan table.

**Related:** EPIC-005

### SPRINT-4 · approved · source: plan:Sprint 4

Sprint 4 combines three epic goals -- Ticket Search, Dashboard, and Plans and Monetization -- with a capacity of 30 points.

Plan v1, approved. Goal: EPIC-003 Ticket Search + EPIC-004 Dashboard + EPIC-007 Plans and Monetization. Capacity: 30 points. Assigned item details are captured in the sprint plan table.

**Related:** EPIC-003, EPIC-004, EPIC-007

### SPRINT-5 · approved · source: plan:Sprint 5

Sprint 5 targets EPIC-006 (AI Document Assistant) with a capacity of 30 points.

Plan v1, approved. Goal: EPIC-006 AI Document Assistant. Capacity: 30 points. Assigned item details are captured in the sprint plan table.

**Related:** EPIC-006

### SPRINT-6 · approved · source: plan:Sprint 6

Sprint 6 combines two epic goals -- Ticket and User REST APIs, and Setup and Usage Documentation -- with a capacity of 30 points.

Plan v1, approved. Goal: EPIC-008 Ticket and User REST APIs + EPIC-009 Setup and Usage Documentation. Capacity: 30 points. Assigned item details are captured in the sprint plan table.

**Related:** EPIC-008, EPIC-009
<!-- sdlc:auto:end narrative -->
