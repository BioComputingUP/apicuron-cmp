---
title: Core concepts
description: Data subjects, clauses, consent decisions, administrators and events.
---

## Data subject

A **data subject** is a contributor or curator on your resource. The CMP identifies data subjects **only by their [ORCID iD](https://orcid.org)**, for example `0000-0002-1825-0097`, and stores no names or email addresses.

Users prove they own an ORCID iD by signing in through ORCID OAuth. The CMP also checks the iD's checksum and confirms that it exists in the ORCID registry.

## Clause

A **clause** is a single statement a user can consent to, for example _"Share my curation activity with APICURON"_. Your administrators manage clauses in the dashboard.

| Field         | Description                                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| `identifier`  | Stable, URL-safe id (`a-z`, `0-9`, `-`), e.g. `share-with-apicuron`. Used by the widget, the API and webhooks. |
| `name`        | Short title shown in the widget.                                                                               |
| `description` | Full text of what the user agrees to.                                                                          |

Deleting a clause is a _soft delete_: the clause is hidden, but its history is kept.

## Consent decision

A **decision** is a data subject's latest choice on a clause.

| Status  | Value      | Meaning                                               |
| ------- | ---------- | ----------------------------------------------------- |
| Granted | `1`        | The user explicitly agreed.                           |
| Revoked | `0`        | The user withdrew consent.                            |
| _None_  | HTTP `404` | The user never decided. Treat this as **no consent**. |

## Roles

| Role                          | Signs in with                   | Can                                                         |
| ----------------------------- | ------------------------------- | ----------------------------------------------------------- |
| **Administrator**             | Username + password (dashboard) | Manage clauses and webhooks; read all decisions             |
| **ORCID user** (data subject) | ORCID, through the widget       | Grant or revoke their own consent; read their own decisions |

## Events

The backend never updates a consent record in place. Every change is **appended** as an event to a per-clause KurrentDB stream:

- `ClauseCreated`, `ClauseModified`, `ClauseDeleted`
- `UserGrantedConsent`, `UserRevokedConsent`

The events feed two consumers:

- the **read model** (SQLite) that answers API queries
- the **webhook dispatcher** that notifies subscribers

See [Events & webhook payloads](/partners/reference/events/).

:::note[Eventual consistency]
The read model and webhooks are updated asynchronously, usually within milliseconds of the write. A query sent _immediately_ after a grant or revoke may still return the previous state.
:::
