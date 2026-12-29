# Deployment Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start how-it-deploys -->
Pushes to `main` run `.github/workflows/deploy.yml`, which builds the API image (if there is a backend) and deploys the SPA to AWS Amplify. Commits touching only `docs/sdlc/**` don't deploy. Deployments can also be started from the platform's Deployment tab.
<!-- sdlc:auto:end how-it-deploys -->

<!-- sdlc:auto:start environments -->
| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Web SPA | React 19 static build | Static files behind a web host (AWS S3 + CloudFront or equivalent), separate origin from the API | CDN-served static assets | dev |
| API service | FastAPI 0.115 under Uvicorn | Python 3.12 container on AWS (ECS/EC2) | 1-2 instances at this scale | dev |
| Worker service | RQ document processing worker | Python 3.12 container on AWS, shares the API image | 1 worker process | dev |
| PostgreSQL | PostgreSQL 16 with pgvector extension | Amazon RDS for PostgreSQL 16 with encryption at rest | Single instance, backups enabled | dev |
| Redis | Redis 7 queue and cache | redis:7-alpine container (or Amazon ElastiCache) | Single node | dev |
| Meilisearch | Meilisearch v1.10.3 | getmeili/meilisearch:v1.10.3 container on AWS | Single node | dev |
| Amazon S3 | S3 bucket for documents and attachments | AWS S3 with server-side encryption and TLS | Managed | dev |
<!-- sdlc:auto:end environments -->

<!-- sdlc:auto:start live -->
**Frontend URL:** https://pfff138e33e05.d3j61xaup4zgrx.amplifyapp.com

**Backend URL:** https://52-89-195-153.sslip.io/apps/fff138e33e05/

**Database:** PostgreSQL · app

**Version:** d853bebffd9f

**Commit:** `d853beb`

**Finished:** 2026-12-29
<!-- sdlc:auto:end live -->

<!-- sdlc:auto:start topology -->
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
<!-- sdlc:auto:end topology -->
