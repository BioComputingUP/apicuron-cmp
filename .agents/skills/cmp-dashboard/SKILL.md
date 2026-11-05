---
name: cmp-dashboard
description: Guidelines for the apicuron-cmp admin dashboard (Angular 22, standalone components, signals), its services, authentication and runtime configuration. Use this skill primarily when working in the `server/dashboard` directory.
---

# Dashboard Guidelines

> [!TIP]
> Leverage the `angular-developer` skill for framework best practices (standalone components, signals, `input()`/`output()`, new control flow).

## 0. Basics

- Node 24 (`/server/dashboard/.nvmrc`). `npm start` (dev server :4200), `npm test` (Vitest), `npm run lint` (angular-eslint, incl. template accessibility), `npx ng build`.
- Pages: `overview` (all decisions), `clauses` (create/edit/delete), `users` (decisions per ORCID iD), `webhooks` (endpoints, secrets, test pings, delivery log). Routes in `src/app/app.routes.ts`.

## 1. Smart / Dumb Component Pattern

- Pages (`pages/*`) are smart: they inject services and orchestrate actions.
- Components (`components/*`) are presentational: data in via `input()`, events out via `output()`; they do not inject `AuthService`, `Router` or `HttpClient`. (`DashboardNavbarComponent` still uses decorator `@Output`; prefer `output()` for new code. `SidebarComponent` is static navigation.)

## 2. Services own all HTTP and state

- `AppConfigService`: API location. Use `config.url('/path')` for every API call (→ same-origin `/api/path`); never import `environment` in services/components. The server serves the dashboard, so there is no runtime config; `ng serve` proxies `/api` via `proxy.conf.mjs`.
- `AuthService`: token storage, `login()`, `logout()`, `isLoggedIn()`, `currentUser()`, `needsSetup()`, `setup()`. Guards and components must use it rather than `localStorage`, `jwtDecode` or raw HTTP.
- `ClauseService`, `ConsentService`, `WebhookService`: signal-based state (`signal`/`computed`) plus async methods.
- `authInterceptor` adds the admin JWT to API calls.

## 3. Read-model delay

Writes go to KurrentDB first; lists are refreshed after `config.safetyDelay` ms because the read model is eventually consistent.
