<!-- sdlc:auto:start adr -->
# ADR-0003: Use PostgreSQL 16 for Database

Status: Accepted  
Date: 2026-12-29

## Context and Problem Statement

Which Database technology does the project use? Decided in architecture v1.

## Considered Options

- PostgreSQL 16
- MySQL
- MongoDB

## Decision Outcome

Chosen option: PostgreSQL 16, because Holds the relational data (users, sessions, tickets, threaded messages, documents, plan status) and the document embeddings via pgvector in the same database, so tickets and the AI search index are backed up together with no separate vector store.

## Consequences

pgvector similarity search is ample for a few hundred users and a modest document set; a dedicated vector database would only matter at far larger scale (NFR-013).
<!-- sdlc:auto:end adr -->