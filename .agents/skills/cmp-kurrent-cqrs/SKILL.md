---
name: cmp-kurrent-cqrs
description: Event Sourcing and CQRS patterns with KurrentDB in the apicuron-cmp backend (aggregates, projections, reactors, checkpoints, webhooks) for GDPR compliance.
---

# CMP Kurrent CQRS & Event Sourcing

## 1. Context & GDPR

KurrentDB's append-only log is the **source of truth and audit trail** (GDPR demonstration of compliance). The application never updates or deletes events. SQLite only holds derived state and can be rebuilt.

## 2. Key directories

- `/server/api/src/clause-manager`: `ClauseModel` (`defineModel`, stream category `clause`, streams `clause-<identifier>`), events in `models/clause.event.ts`, `ClauseProjector`.
  Events: `ClauseCreated`, `ClauseModified`, `ClauseDeleted`, `UserGrantedConsent`, `UserRevokedConsent` (consent events carry `clauseHash`, a fingerprint of the clause wording, see `models/clause-hash.ts`).
- `/server/api/src/consent-manager`: grant/revoke commands and consent queries.
- `/server/api/src/webhooks`: outbox reactor + dispatcher.
- `/server/api/src/kurrent`: `SqliteCheckpointStore` (registered globally under `CheckpointStoreToken`).
- `/server/api/libs/nestjs-kurrent`: the local library (models, repository, subscriptions, `@Projection`, `@Reactor`).

## 3. Workflows

### Gather consent (write)

Controller validates the ORCID user (JWT `sub` must equal `orcidId`, ORCID iD exists) → `ClauseModel.grantUserConsent/revokeUserConsent` validates business rules and appends the event.

### Projections (read model)

`@Projection` handlers subscribe to `$ce-clause` and update SQLite (`clauses`, `users`, `userConsentDecisions`). Queries read SQLite synchronously; the read model is **eventually consistent** (milliseconds behind writes).

### Reactors (side effects) & webhooks

`WebhookOutboxReactor` (`@Reactor`, `startFrom: 'checkpoint'`, `errorStrategy: 'retry'`) inserts one `webhook_deliveries` row per matching webhook (unique per webhook+event id, so replays are idempotent). `WebhookDispatcherService` sends due deliveries every 2 s (HMAC-SHA256 over `<timestamp>.<body>`, headers `X-CMP-*`), retries with backoff for ~24 h, then marks them `failed`.

### Checkpoints — important rules

- Checkpoints are persisted in SQLite (`kurrent_checkpoints`). They are expressed as **revisions of the subscribed stream**: for `$ce-clause` (read with `resolveLinkTos`) that is `resolved.link.revision`, never `event.revision` (revision in the original stream) or `commitPosition` (global log position).
- Projections are processed before reactors, sequentially, so webhook receivers see an up-to-date read model. Projection handlers that need several writes to be atomic use a synchronous `db.transaction` (see `cmp-backend`).
- Deleting the SQLite file resets the read model and checkpoints → projections replay from the start; reactors start from "now" on first run (no notifications for history). It also deletes admin accounts and webhook endpoints, which are not event-sourced.
- CLI runs set `KURRENT_ENABLE_SUBSCRIPTIONS=false` (no subscriptions, no dispatcher).

## 4. Tooling

- KurrentDB client: `@kurrent/kurrentdb-client`
- NestJS wrapper: local `@biocomputingup/nestjs-kurrent`

_For general backend guidelines, refer to the `cmp-backend` skill._
