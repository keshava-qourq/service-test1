# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Email-and-password sign-up and login for a single-company help desk with three roles (end-user, support agent, admin), authenticated and role-based access, plus admin user management.

Session security stated as checkable outcomes (sessions expire, logout/deactivation end sessions, passwords hashed) without prescribing mechanism. Assumptions: single tenant with no per-company data isolation; no industry-specific compliance regime applies, only standard protections (encryption in transit/at rest, RBAC, authenticated access).

**Related:** US-001, US-002, US-003, US-004, US-005

### EPIC-002 · approved · source: planning:EPIC-002

End-users raise tickets with subject, description and optional attachments; tickets carry status and a threaded reply history; agents view, filter, reply and change status, with email notification on reply.

Assumptions: standard ticket statuses Open/In Progress/Resolved/Closed, exact fields not formally confirmed; email notifications cover agent-reply events only (not ticket-created or status-change). Ticket content may contain PII and is accessible only to authenticated, authorized users.

**Related:** US-006, US-007, US-008, US-009, US-010, US-011, US-012, US-013

### EPIC-003 · approved · source: planning:EPIC-003

End-users search their own tickets by keyword with typo tolerance, powered by Meilisearch.

Assumption: load testing (many concurrent searches, very large volumes) is out of scope at this small scale.

**Related:** US-014

### EPIC-004 · approved · source: planning:EPIC-004

A dashboard shows ticket counts for the signed-in user's role, with counts cached in Redis to avoid recomputation on every view.

No additional detail beyond the stated goal was provided.

**Related:** US-015

### EPIC-005 · approved · source: planning:EPIC-005

Admins upload help documents (PDF, DOCX) stored in S3; each upload is processed asynchronously via a Redis queue, showing Processing/Ready/Failed, with embeddings generated locally and stored in pgvector.

Documents may contain internal company information and are admin-managed. Assumption: no external embedding API is used. Requires AWS/S3 credentials.

**Related:** US-016, US-017, US-018, US-019

### EPIC-006 · approved · source: planning:EPIC-006

An AI assistant answers questions using pgvector similarity retrieval over Ready documents, with context passed to Anthropic; it shows the source passage and declines when no relevant source is found.

The assistant is the Pro-gated feature for end-users; agents and admins have access as part of their role. Requires ANTHROPIC_API_KEY. The assistant supplements but does not replace human agents.

**Related:** US-020, US-021, US-022, US-023

### EPIC-007 · approved · source: planning:EPIC-007

Two-tier self-serve subscription (Free and Pro) with upgrade via Stripe Checkout in test mode; Pro gates only the AI assistant.

Tickets, agent replies and search are available on Free. Assumption: no usage metering, annual billing, refunds or multiple currencies in v1. Card data is handled entirely by Stripe and never stored by the app. Requires Stripe keys.

**Related:** US-024, US-025

### EPIC-008 · approved · source: planning:EPIC-008

REST APIs for tickets and users, authenticated and role-aware, mirroring the web application's permissions.

The web pages and the API run on different web addresses; authentication is token/credential-based rather than relying on cross-site session cookies.

**Related:** US-026, US-027

### EPIC-009 · approved · source: planning:EPIC-009

Basic documentation to set up and operate the application, covering required services, credentials and everyday usage.

Required credentials include ANTHROPIC_API_KEY, SENDGRID_API_KEY, Stripe keys and AWS/S3 credentials. All example secrets must use angle-bracket placeholders, never real-looking values.

**Related:** US-028, US-029
<!-- sdlc:auto:end narrative -->
