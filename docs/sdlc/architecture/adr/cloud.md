<!-- sdlc:auto:start adr -->
# ADR-0004: Use AWS for Cloud

Status: Accepted  
Date: 2026-12-29

## Context and Problem Statement

Which Cloud technology does the project use? Decided in architecture v1.

## Considered Options

- AWS
- Google Cloud
- Azure

## Decision Outcome

Chosen option: AWS, because S3 already holds the uploaded documents and attachments, so hosting the app, RDS PostgreSQL and object storage in one AWS account gives one bill and one set of security controls, with encryption at rest and in transit for PII in tickets and documents.

## Consequences

Single-account single-tenant setup is simplest here; multi-region/HA is unnecessary at this scale (NFR-013, NFR-016).
<!-- sdlc:auto:end adr -->