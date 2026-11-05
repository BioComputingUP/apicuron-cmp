---
name: cmp-architecture
description: High-level architectural overview and interaction guidelines for the apicuron-cmp full-stack repository (backend, consent widget, dashboard, docs).
---

# CMP Architecture & Orchestration

The APICURON Consent Management Platform (CMP) is **self-hosted by each partner** (scientific resource). It collects explicit GDPR consent from contributors identified by ORCID, keeps an append-only audit trail, and notifies APICURON and the partner's systems through webhooks. Target decisions are listed in `/MISALIGNMENTS.md` (section 0).

## 1. Components

| Component       | Path                | Stack                                        | Node (`.nvmrc`)         | Skill                             |
| --------------- | ------------------- | -------------------------------------------- | ----------------------- | --------------------------------- |
| Backend API     | `/server/api`       | NestJS 11, CQRS, KurrentDB, Drizzle + SQLite | 24                      | `cmp-backend`, `cmp-kurrent-cqrs` |
| Consent widget  | `/consent-lib`      | Angular 14 library + Angular Elements        | 16, in its Docker image | `cmp-consent-lib`                 |
| Admin dashboard | `/server/dashboard` | Angular 22 (standalone, signals)             | 24                      | `cmp-dashboard`                   |
| User docs       | `/docs`             | Astro Starlight                              | 24                      | –                                 |

`/server/api` and `/server/dashboard` ship as **one image** (`server/Dockerfile`): API under `/api`, dashboard at `/`, widget at `/widget/widget.js`. Repository tooling (Prettier, hooks, commitlint) lives in the root `package.json`; run repo-wide checks from the root (`npm run lint`, `npm run format:check`, `npm run lib:check`). Run `nvm use` in a project folder before its own npm commands.

## 2. How they interact

- **Widget → Backend:** `<ac-consent-gather>` signs the user in with ORCID (popup → `/api/orcid/oauth/callback` → `/api/orcid/oauth/exchange`), then calls `POST /api/consent/grant|revoke` and reads `GET /api/consent/:clause/:orcid` with the ORCID-user JWT. On start-up it checks `GET /api/version` against its `API_COMPAT` range (console warning on mismatch).
- **Dashboard → Backend:** same-origin `/api` with the admin JWT for clauses, consent overview (`GET /api/consent`), webhooks.
- **Backend → partners/APICURON:** signed webhooks from an outbox (see `cmp-kurrent-cqrs`).
- **Widget distribution:** `consent-lib` publishes `@biocomputingup/apicuron-consent` (Angular lib) and `@biocomputingup/apicuron-consent-wc` (`widget.js`) with the repository version. The server image builds the widget from source through the `consent-lib` named build context (`docker-bake.hcl`) and serves it at `/widget/widget.js` (`WIDGET_DIR`).

## 3. Workflow guidelines

1. **API contracts:** keep the widget's `ConsentClientService` and the dashboard services in sync with the backend DTOs. Access rules (D2): `GET /consent` and `GET /consent/:clause_id` admin-only; `GET /consent/:clause_id/:orcid` ORCID self-access.
2. **Local stack:** `npm run lib:build` (widget), then `docker compose up` (dashboard :4200 proxying `/api`, API :3000/api, KurrentDB :2113).
3. **Docs:** user-facing changes (endpoints, env vars, widget API) must be reflected in `/docs` (partner + admin flows). Contributor notes live in the root `README.md`.
4. **Production:** `docker-compose.prod.yml` pulls `ghcr.io/biocomputingup/apicuron-cmp-server:<CMP_VERSION>`; KurrentDB is internal-only.
5. **Commits & releases:** Conventional Commits (enforced by commitlint). release-please derives one repository version from them; the release publishes both npm packages and the server image. Breaking API changes: `feat!:` and bump `API_VERSION` (server) / `API_COMPAT` (library).
