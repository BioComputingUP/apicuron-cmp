---
title: Review consent
description: See who has granted or revoked consent, and when.
---

The **Overview** page lists every contributor who has made a decision, identified by ORCID iD, with their status for each clause:

| Status         | Meaning                                                      |
| -------------- | ------------------------------------------------------------ |
| **Granted**    | The contributor agreed.                                      |
| **Revoked**    | The contributor withdrew their consent.                      |
| _(not listed)_ | The contributor never decided. Treat this as **no consent**. |

Only the **latest** decision is shown. To see the full history, for example to answer an auditor or a contributor's question, use the [audit trail](/admins/audit-trail/).

## Look up one contributor

On **Users**, search by ORCID iD to see all of that contributor's decisions.

## Contributors can only change their own consent

Administrators **cannot** grant or revoke consent on someone's behalf. Only the contributor can, by signing in with ORCID through the widget. This keeps every decision attributable to the person it concerns.

If a contributor asks you to withdraw their consent, point them to the page with the widget. If they can't use it, record the request through your organisation's usual data-protection process.

## Exporting

Your technical team can export every decision through the API (`GET /consent`, admin only). See [Query consent](/partners/query-consent/).
