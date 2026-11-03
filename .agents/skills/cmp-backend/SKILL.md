---
name: cmp-backend
description: Development guidelines for the apicuron-cmp NestJS 11 backend, including testing, database, and Node version requirements.
---

# CMP Backend Development Guidelines

This skill provides guidelines for working on the `backend` directory of the APICURON Consent Management Platform (apicuron-cmp).

## 1. Node Version Requirement
**Always** ensure you are using the correct Node.js version before running any scripts.
- The required Node version is `lts/jod` (Node.js 22).
- It is specified in `/backend/.nvmrc`. Use `nvm use` when operating in this directory.

## 2. Technology Stack
- **Framework:** NestJS 11
- **Database:** SQLite via `@libsql/client`
- **ORM:** Drizzle ORM (`drizzle-orm`, `drizzle-kit`)
- **Event Sourcing:** KurrentDB via `@kurrent/kurrentdb-client` and `@biocomputingup/nestjs-kurrent`

## 3. Testing
The backend is fully tested. Whenever you modify logic in the backend:
- Ensure you run tests via `npm run test` or `npm run test:e2e`.
- Maintain test coverage for newly added files.
- When running tests manually, run `npx jest` from the backend directory using the appropriate node version via nvm (e.g. `source ~/.nvm/nvm.sh && nvm use && npx jest`).

## 4. Scripts & Build
- Formatting: `npm run format`
- Linting: `npm run lint`
- Building: `npm run build`
- Dev Server: `npm run start:dev`

## 5. Directory Structure
Work primarily in `/backend/src`. For logic related to the CQRS patterns and KurrentDB Event Sourcing, defer to the specialized `cmp-kurrent-cqrs` skill.

## 6. Configuration & Setup Notes
- **ORCID sandbox:** development uses the ORCID sandbox. The target is an explicit `ORCID_SANDBOX=true|false` flag (task `CONF-1` in `/MISALIGNMENTS.md`); today, sandbox mode is inferred from the `ORCID_API_URL` hostname containing `sandbox`.
- **Admin accounts:** `src/cli.ts` (nest-commander) provides `create-admin`. Run it with `npx tsx src/cli.ts create-admin`. The target is an `npm run create-admin` script that can also add more admins (task `CONF-3`). The CLI disables KurrentDB subscriptions through `KURRENT_ENABLE_SUBSCRIPTIONS=false`.
- **Migrations:** Drizzle migrations in `/backend/drizzle` are applied automatically at startup.
- **KurrentDB lib:** `@biocomputingup/nestjs-kurrent` is the local library at `/backend/libs/nestjs-kurrent`, not an npm package.
- **User-facing docs** live in `/frontend/docs` (Starlight). Update them when you change an endpoint, an env var or the widget API.
