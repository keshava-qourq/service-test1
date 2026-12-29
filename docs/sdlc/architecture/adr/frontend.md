<!-- sdlc:auto:start adr -->
# ADR-0001: Use React 19 for Frontend

Status: Accepted  
Date: 2026-12-29

## Context and Problem Statement

Which Frontend technology does the project use? Decided in architecture v1.

## Considered Options

- React 19
- Vue
- Svelte

## Decision Outcome

Chosen option: React 19, because Built as a Vite SPA on a separate origin from the API; handles the live-updating ticket inbox, threaded view, admin Processing/Ready/Failed states and chat assistant well. Reads the API base URL from VITE_API_BASE_URL and sends the opaque session token as Authorization: Bearer.

## Consequences

A SPA needs its own auth-token handling and client-side routing rather than relying on server-rendered cookie sessions, which suits the two-origin deployment here.
<!-- sdlc:auto:end adr -->