---
name: cmp-backend
description: Development guidelines for the apicuron-cmp NestJS 11 backend, including testing, database, configuration and Node version requirements.
---

# CMP Backend Development Guidelines

Guidelines for the `backend` directory of the APICURON Consent Management Platform.

## 1. Node Version Requirement

**Always** use Node.js 24, as specified in `/server/api/.nvmrc`: `source ~/.nvm/nvm.sh && nvm use`.

## 2. Technology Stack

- **Framework:** NestJS 11 (global `ValidationPipe` with `whitelist` + `transform` in `configureApp`, `src/main.ts`)
- **Read model:** SQLite via `better-sqlite3` + Drizzle ORM (`drizzle-orm`, `drizzle-kit`). One synchronous connection per process (`openDatabase` in `src/database/database.providers.ts`), with WAL, `foreign_keys=ON` and a 5 s busy timeout. Migrations run at startup.
  - Transactions are **synchronous**: `db.transaction((tx) => { tx.insert(...).run(); tx.query.x.findFirst(...).sync(); })`. Never pass an `async` callback, and never `await` inside it. Drizzle rejects that at the type level, and an awaited transaction would let other writes interleave.
  - Outside transactions, the usual `await db.select()...` style works unchanged.
- **Event store:** KurrentDB via `@kurrent/kurrentdb-client` and the **local** library `@biocomputingup/nestjs-kurrent` (`/server/api/libs/nestjs-kurrent`, mapped through tsconfig paths and Jest `moduleNameMapper`; it is not an npm dependency)

## 3. Modules (`src/`)

- `auth`: JWT (HS256, 12h), `AuthGuard`, `@Authenticated()` (admin) and `@OrcidAuthenticated()` (ORCID user)
- `admin-auth`: admin setup/login (`createAdmin` works anytime; `setup` only for the first admin)
- `clause-manager`: clause aggregate (`ClauseModel`), projector, clause endpoints; `clause-errors.ts` maps domain errors to 4xx
- `consent-manager`: grant/revoke and consent queries (access rules D2)
- `orcid`: ORCID OAuth + registry checks
- `webhooks`: outbox reactor, dispatcher, admin API
- `widget`: serves `/widget/widget.js` and `/widget/manifest.json` (outside the `/api` prefix)
- `version`: `GET /api/version` → `{ version, apiVersion }`; bump `API_VERSION` (`src/version/version.ts`) when the HTTP contract changes
- `dashboard/serve-dashboard.ts`: serves the dashboard build (`DASHBOARD_DIR`) at `/` with SPA fallback; every route is under `API_PREFIX` (`/api`), set in `configureApp` (`main.ts`)
- `kurrent`: SQLite checkpoint store for subscriptions
- `config/app-config.ts`: env parsing helpers (CORS, ORCID sandbox, background jobs)

## 4. Configuration

Root `.env.example` documents every variable. Key ones: `JWT_SECRET` (required, startup fails without it), `CORS_ORIGINS`, `DB_FILE_PATH`, `KURRENTDB_CONNECTION_STRING`, `ORCID_*`, `ORCID_SANDBOX` (explicit flag; inferring from `ORCID_API_URL` is deprecated), `WIDGET_DIR`, `DASHBOARD_DIR` (both set by the server image).

## 5. Testing

- Unit: `npm test` (Jest; DB tests call `openDatabase({ filePath: ':memory:', ... })` with the real migrations).
- E2E: `npm run test:e2e` boots `AppModule` against a real KurrentDB (`docker compose up -d kurrentdb`; uses `KURRENTDB_CONNECTION_STRING=kurrentdb://localhost:2113?tls=false` by default). Covers ACLs, webhook signing, and delivery across restarts.
- Add specs for every new provider/controller.

## 6. Scripts

- `npm run start:dev` / `npm run build` / `npm run start:prod` (`node dist/src/main`; the output root is `dist/src` because `libs/` is compiled too)
- `npm run create-admin` (interactive; `node dist/src/cli.js create-admin`, build or run start:dev first)
- `npm run db:generate` (Drizzle migration from `src/database/schema` into `drizzle/`; migrations run automatically at startup)
- `npm run lint` / `npm run format`

For event sourcing, projections, reactors and webhooks, see `cmp-kurrent-cqrs`.
