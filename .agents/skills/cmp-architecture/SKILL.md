---
name: cmp-architecture
description: High-level architectural overview and interaction guidelines for the apicuron-cmp full-stack repository (backend, consent widget, dashboard, docs).
---

# CMP Architecture & Orchestration

The APICURON Consent Management Platform (CMP) is **self-hosted by each partner** (scientific resource). It collects explicit GDPR consent from contributors identified by ORCID, keeps an append-only audit trail, and notifies APICURON and the partner's systems through webhooks. Target decisions are listed in `/MISALIGNMENTS.md` (section 0).

## 1. Components

| Component       | Path                | Stack                                        | Node (`.nvmrc`)    | Skill                             |
| --------------- | ------------------- | -------------------------------------------- | ------------------ | --------------------------------- |
| Backend API     | `/backend`          | NestJS 11, CQRS, KurrentDB, Drizzle + SQLite | 24                 | `cmp-backend`, `cmp-kurrent-cqrs` |
| Consent widget  | `/consent-lib`      | Angular 14 library + Angular Elements        | 16 (`lts/gallium`) | `cmp-consent-lib`                 |
| Admin dashboard | `/server/dashboard` | Angular 22 (standalone, signals)             | 24                 | `cmp-dashboard`                   |
| User docs       | `/docs`             | Astro Starlight                              | 24                 | –                                 |

Run `nvm use` in each project folder before npm commands.

## 2. How they interact

- **Widget → Backend:** `<ac-consent-gather>` signs the user in with ORCID (popup → `/orcid/oauth/callback` → `/orcid/oauth/exchange`), then calls `POST /consent/grant|revoke` and reads `GET /consent/:clause/:orcid` with the ORCID-user JWT.
- **Dashboard → Backend:** admin JWT for clauses, consent overview (`GET /consent`), webhooks.
- **Backend → partners/APICURON:** signed webhooks from an outbox (see `cmp-kurrent-cqrs`).
- **Widget distribution:** `consent-lib` publishes `@biocomputingup/apicuron-consent` (Angular lib) and `@biocomputingup/apicuron-consent-wc` (`widget.js`) with the same version. The backend pins the `-wc` package and serves it at `/widget/widget.js` (`WIDGET_DIR` overrides the location, e.g. in dev compose).

## 3. Workflow guidelines

1. **API contracts:** keep the widget's `ConsentClientService` and the dashboard services in sync with the backend DTOs. Access rules (D2): `GET /consent` and `GET /consent/:clause_id` admin-only; `GET /consent/:clause_id/:orcid` ORCID self-access.
2. **Local stack:** `docker compose up` (backend :3000, dashboard :4200, KurrentDB :2113). Build the widget once with `npm run build:wc` in `/consent-lib` so the backend can serve it.
3. **Docs:** user-facing changes (endpoints, env vars, widget API) must be reflected in `/docs` (partner + admin flows). Contributor notes live in the root `README.md`.
4. **Production:** `docker-compose.prod.yml` (backend `prod` image, dashboard nginx image with runtime `config.json`, internal-only KurrentDB).
