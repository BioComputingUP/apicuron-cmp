---
title: Overview
description: What the APICURON CMP is, how it is hosted, and how its parts fit together.
---

The **APICURON Consent Management Platform (CMP)** is a self-hosted service that a scientific resource (a _partner_) runs on its own infrastructure. It records whether the resource's contributors, identified by ORCID iD, have consented to sharing their personal data with APICURON. Whenever that consent changes, it notifies APICURON and the partner's own systems.

## Why it exists

During the APICURON implementation study with EBI resources (IntAct, Reactome, BioModels, Rfam, Pfam…), resources had to exclude every contribution from users who had not **explicitly** consented to sharing, as the GDPR requires. The CMP gives each resource a ready-made consent mechanism with these properties:

- **Explicit and informed.** Users sign in with ORCID and actively grant or revoke consent for a clearly worded clause.
- **Withdrawable.** Revoking is as easy as granting (GDPR Art. 7(3)).
- **Demonstrable.** Every decision is an immutable event in an append-only log (Art. 5(2), 7(1)).
- **Propagated.** APICURON and your services are notified of every change through signed webhooks.

## Hosting model

Each partner runs **its own CMP instance** and acts as the data controller for it:

- The partner's administrators define the **clauses** that their users consent to.
- The partner embeds the **widget** in its website.
- The partner registers **webhooks**: one for APICURON, and any number for its own systems.

There is no central CMP operated by APICURON.

## Architecture

```
  Your website                            Your admins
  ┌──────────────────────────┐            ┌──────────────────────────┐
  │ <script src=".../widget/ │            │  Dashboard  (/)          │
  │   widget.js">            │            │  clauses · consent ·     │
  │ <ac-consent-gather>      │            │  webhooks                │
  └───────────┬──────────────┘            └────────────┬─────────────┘
              │ ORCID sign-in, grant/revoke             │ admin JWT
              ▼                                         ▼
     ┌─────────────────────────────────────────────────────────────┐
     │       CMP server: API (/api) · dashboard · widget            │
     │  commands ──► KurrentDB (append-only event log)              │
     │  projector ◄── events ──► SQLite read model (queries)        │
     │  webhook dispatcher ◄── events ──► signed POSTs              │
     └───────────────────────────────┬─────────────────────────────┘
                                     │ webhooks
                     ┌───────────────┴───────────────┐
                     ▼                               ▼
                 APICURON                     Your own services
```

| Component     | What it does                                                                                                                                                                |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Server**    | One container: the REST API at `/api` (ORCID sign-in, event store writes, read model, webhook delivery), the dashboard at `/` and the widget script at `/widget/widget.js`. |
| **KurrentDB** | Append-only event store and source of truth for the audit trail.                                                                                                            |
| **Dashboard** | Admin UI, served by the server.                                                                                                                                             |
| **Widget**    | `<ac-consent-gather>` web component, also available as an Angular 14 library.                                                                                               |

## Scope

:::note[What the CMP does not cover]
The CMP stores consent records only. It does not handle access requests (Art. 15) or the erasure of other personal data (Art. 17). The application only ever appends to the log, but the integrity of the underlying storage (disks, backups, host access) is the hosting organisation's responsibility.
:::

## Next steps

1. [Core concepts](/partners/concepts/)
2. [Deploy](/partners/deploy/), then [configure](/partners/configuration/) and [register with ORCID](/partners/orcid/)
3. [Embed the widget](/partners/embed-widget/) and [connect APICURON](/partners/apicuron/)
