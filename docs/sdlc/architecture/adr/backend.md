<!-- sdlc:auto:start adr -->
# ADR-0002: Use FastAPI 0.115 for Backend

Status: Accepted  
Date: 2026-12-29

## Context and Problem Statement

Which Backend technology does the project use? Decided in architecture v1.

## Considered Options

- FastAPI 0.115
- Django REST Framework
- Flask

## Decision Outcome

Chosen option: FastAPI 0.115, because Coordinates the AI and document workflow in Python: upload, enqueue, local embeddings, pgvector retrieval and Anthropic calls, plus clean ticket/agent/admin REST APIs. The Python ecosystem gives first-class embedding and AI SDK support.

## Consequences

Background document processing runs in a separate RQ worker rather than inside request handlers, adding a worker process to operate but keeping uploads non-blocking (NFR-011).
<!-- sdlc:auto:end adr -->