---
name: cmp-architecture
description: High-level architectural overview and interaction guidelines for the apicuron-cmp full-stack repository.
---

# CMP Architecture & Orchestration

This skill provides a high-level view of how the `frontend` and `backend` interact in the APICURON Consent Management Platform (apicuron-cmp).

## 1. Component Boundaries
- **Backend (NestJS):** Exposes an API serving the logic for Consent, Permissions, and ORCID management. It acts as the authoritative Query Interface and relies on KurrentDB for event sourcing to meet GDPR auditing obligations.
- **Frontend (Angular):** Exposes an embeddable widget via a Web Component (`apicuron-consent-wc`) compiled from an Angular library (`apicuron-consent`). The frontend acts as the client to the backend's API to collect and explicitly gather user consent.

## 2. Workflow Guidelines
When implementing a full-stack feature:
1. **API Contracts:** Ensure the frontend's API client correctly maps to the DTOs and endpoints exposed by the NestJS backend.
2. **Environment Synchronization:** Be mindful of Node versions (`lts/gallium` for frontend/consent-lib, `lts/jod` for backend) when switching between terminals. Ensure you use `nvm use` in each respective directory.
3. **Local Testing:** Test changes by running the backend (`npm run start:dev` in `/backend`) and the frontend demo app (`npm run watch:app` in `/frontend`).

## 3. Reference Skills
- Backend implementation: See `cmp-backend`
- Frontend implementation: See `cmp-frontend`
- Backend CQRS logic: See `cmp-kurrent-cqrs`
