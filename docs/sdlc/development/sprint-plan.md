# Sprint Plan

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start sprints -->
## Sprint 1: Sprint 1

EPIC-001 Accounts, Roles and Access Control

Capacity: 30 points · Committed: 19

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-001 | Story | Sign up with email and password | 3 | backend-agent | — |
| US-002 | Story | Log in to my account | 3 | backend-agent | US-001 |
| US-004 | Story | Restrict features by role | 5 | backend-agent | US-002 |
| US-003 | Story | Log out and session expiry | 3 | backend-agent | US-002 |
| US-005 | Story | Admin manages users | 5 | backend-agent | US-004 |

## Sprint 2: Sprint 2

EPIC-002 Support Tickets

Capacity: 30 points · Committed: 28

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-006 | Story | Raise a support ticket | 3 | backend-agent | US-002 |
| US-008 | Story | View and list my own tickets | 3 | frontend-agent | US-006 |
| US-009 | Story | View ticket detail with status and threaded history | 3 | frontend-agent | US-006 |
| US-010 | Story | Agent views and filters tickets | 3 | frontend-agent | US-006 |
| US-011 | Story | Agent replies to a ticket | 5 | backend-agent | US-009, US-010 |
| US-012 | Story | Agent changes ticket status | 3 | backend-agent | US-010 |
| US-013 | Story | Notify end-user by email when an agent replies | 3 | integration-agent | US-011 |
| US-007 | Story | Attach files to a ticket | 5 | integration-agent | US-006 |

## Sprint 3: Sprint 3

EPIC-005 Help Document Management and Ingestion

Capacity: 30 points · Committed: 24

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-016 | Story | Admin uploads a help document | 5 | integration-agent | US-004 |
| US-017 | Story | Process uploads asynchronously with status | 8 | backend-agent | US-016 |
| ↳ US-017-T1 | Task | Implement RQ worker job to process queued documents | — | backend-agent | — |
| ↳ US-017-T2 | Task | Add status transition logic and retry endpoint | — | backend-agent | — |
| ↳ US-017-T3 | Task | Wire queue enqueue on document upload | — | backend-agent | — |
| US-018 | Story | Generate and store document embeddings locally | 8 | backend-agent | US-017 |
| ↳ US-018-T1 | Task | Implement text extraction and chunking for PDF/DOCX | — | backend-agent | — |
| ↳ US-018-T2 | Task | Integrate local embedding model to generate vectors | — | backend-agent | — |
| ↳ US-018-T3 | Task | Store embeddings and passage text in pgvector | — | backend-agent | — |
| US-019 | Story | Admin views and manages documents | 3 | frontend-agent | US-016, US-017 |

## Sprint 4: Sprint 4

EPIC-003 Ticket Search + EPIC-004 Dashboard + EPIC-007 Plans and Monetization

Capacity: 30 points · Committed: 18

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-025 | Story | Upgrade to Pro via Stripe Checkout | 8 | integration-agent | US-001 |
| ↳ US-025-T1 | Task | Implement Stripe Checkout session creation endpoint | — | integration-agent | — |
| ↳ US-025-T2 | Task | Implement webhook handler to confirm payment and upgrade plan | — | backend-agent | — |
| ↳ US-025-T3 | Task | Add upgrade/cancel UI flow | — | frontend-agent | — |
| US-014 | Story | Search my tickets by keyword with typo tolerance | 5 | integration-agent | US-006, US-008 |
| US-015 | Story | View ticket count dashboard | 3 | backend-agent | US-006 |
| US-024 | Story | View my plan and upgrade option | 2 | frontend-agent | US-001, US-025 |

## Sprint 5: Sprint 5

EPIC-006 AI Document Assistant

Capacity: 30 points · Committed: 17

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-020 | Story | Pro user asks the AI assistant a question | 8 | integration-agent | US-018 |
| ↳ US-020-T1 | Task | Implement pgvector similarity retrieval over Ready documents | — | backend-agent | — |
| ↳ US-020-T2 | Task | Build Anthropic prompt assembly and API call | — | integration-agent | — |
| ↳ US-020-T3 | Task | Add assistant chat UI | — | frontend-agent | — |
| US-021 | Story | Show the source passage for an answer | 3 | frontend-agent | US-020 |
| US-022 | Story | Decline when no relevant source is found | 3 | backend-agent | US-020 |
| US-023 | Story | Gate the assistant behind the Pro plan | 3 | backend-agent | US-020, US-025 |

## Sprint 6: Sprint 6

EPIC-008 Ticket and User REST APIs + EPIC-009 Setup and Usage Documentation

Capacity: 30 points · Committed: 12

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-026 | Story | Ticket REST API | 5 | backend-agent | US-006, US-008, US-010, US-011 |
| US-028 | Story | Setup documentation | 2 | devops-agent | — |
| US-027 | Story | User REST API | 3 | backend-agent | US-005 |
| US-029 | Story | Usage documentation | 2 | devops-agent | — |

## Unscheduled

_Nothing unscheduled._
<!-- sdlc:auto:end sprints -->
