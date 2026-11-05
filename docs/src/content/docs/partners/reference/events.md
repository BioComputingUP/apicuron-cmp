---
title: Events & webhook payloads
description: The domain events stored in KurrentDB and the webhook payload sent for each.
---

Every state change is an immutable event in KurrentDB, in a stream named `clause-<identifier>`. Webhooks deliver these same events, wrapped in a common envelope.

## Webhook envelope

```json
{
  "id": "<KurrentDB event id, stable across retries>",
  "type": "UserGrantedConsent",
  "occurredAt": "2026-11-03T10:15:00.000Z",
  "data": {}
}
```

## Consent events

These are delivered to webhooks by default.

| Type                 | `data`                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------- |
| `UserGrantedConsent` | `{ "orcid": "0000-0002-1825-0097", "clauseIdentifier": "share-with-apicuron", "status": 1 }` |
| `UserRevokedConsent` | `{ "orcid": "0000-0002-1825-0097", "clauseIdentifier": "share-with-apicuron", "status": 0 }` |

## Clause events

Webhooks receive these only if they opt in.

| Type             | `data`                                            |
| ---------------- | ------------------------------------------------- |
| `ClauseCreated`  | `{ "clauseIdentifier", "name", "description" }`   |
| `ClauseModified` | `{ "clauseIdentifier", "name"?, "description"? }` |
| `ClauseDeleted`  | `{ "clauseIdentifier" }`                          |

## Test event

| Type   | `data`                                        |
| ------ | --------------------------------------------- |
| `ping` | `{}`. Sent by **Send test** in the dashboard. |

## Stored events

In KurrentDB, events keep their internal field names:

- Consent events store `orcidId`, `clause_id`, `timestamp` (ms) and `clauseHash`: a `sha256:` fingerprint of the clause name and description at the moment of the decision, so you can later show which wording the user agreed to. (Events recorded before this field was introduced don't have it.)
- Clause events store `identifier`, `name`, `description`, `adminId` and `onTimestamp`.

These are what your auditors see in the [audit trail](/admins/audit-trail/).
