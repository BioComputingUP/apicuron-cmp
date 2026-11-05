---
title: Integrating with APICURON
description: Connect your CMP to APICURON so that only contributions from consenting users are shared.
---

[APICURON](https://apicuron.org) credits biocurators for their work. Your resource sends it curation activity tied to each contributor's ORCID iD. Under the GDPR, you may only send activity for contributors who have **consented**. The CMP gives you that consent signal.

## How it fits together

```
 contributor ──► <ac-consent-gather> ──► your CMP ──webhook──► APICURON
                                            │
                                            └─webhook──► your export job
```

1. Your administrators create a clause for sharing with APICURON, for example `share-with-apicuron`.
2. Contributors grant or revoke that clause through the widget on your site.
3. APICURON is registered as a **webhook receiver** on your CMP, so it learns about every grant and revocation.
4. Your own export job only sends activity for contributors whose decision is **granted**.

## 1. Create the clause

Ask your administrators to create a clause like this (see [Manage clauses](/admins/clauses/)):

| Field       | Example                                                                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Identifier  | `share-with-apicuron`                                                                                                                         |
| Name        | Share my curation activity with APICURON                                                                                                      |
| Description | Explain what is shared (ORCID iD, curation actions, dates), why (attribution on apicuron.org), and that consent can be withdrawn at any time. |

## 2. Register APICURON's webhook

APICURON gives you a webhook **URL**. Your administrator then:

1. Adds the endpoint on the dashboard's **Webhooks** page, subscribed to `UserGrantedConsent` and `UserRevokedConsent`. Restrict it to the `share-with-apicuron` clause if you have several clauses.
2. Sends the generated **secret** to APICURON over a secure channel, so APICURON can verify the signatures.

See [Manage webhooks](/admins/webhooks/).

## 3. Filter your exports

Wherever your resource builds the activity feed for APICURON, include only contributors who have granted the clause:

- **Event-driven:** keep a local table of consenting ORCID iDs, updated by your own [webhook receiver](/partners/webhooks/).
- **Batch:** before each export, read `GET /consent/share-with-apicuron` with an admin token and keep only entries where `status` is `1` (the list also contains revocations, with `status: 0`).

A contributor without a decision (no entry) has **not** consented.

## 4. Handle withdrawals

When a contributor revokes consent:

- Stop including their activity in future exports right away.
- APICURON receives the same `UserRevokedConsent` event and applies its own retention policy to data it already holds.

## 5. Put the widget where contributors will see it

Good places include the contributor's profile or settings page, the curation submission form, and a dedicated "Credit on APICURON" page. See [Embed the widget](/partners/embed-widget/).
