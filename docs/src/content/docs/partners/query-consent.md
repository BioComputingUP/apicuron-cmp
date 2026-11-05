---
title: Query consent
description: Read consent decisions from the API, as an administrator or as the signed-in user.
---

The CMP backend is the **authoritative source** for consent. Use [webhooks](/partners/webhooks/) to react to changes, and the query API to read the current state, for example for a nightly reconciliation or before a one-off export.

## Who can read what

| Endpoint                         | Who                           | Returns                                                                   |
| -------------------------------- | ----------------------------- | ------------------------------------------------------------------------- |
| `GET /consent`                   | **Admin**                     | Every user with all their decisions                                       |
| `GET /consent/:clause_id`        | **Admin**                     | Every user with a decision on that clause: `{ orcid, status, timestamp }` |
| `GET /consent/:clause_id/:orcid` | **The ORCID user themselves** | That user's decision on that clause                                       |
| `GET /clauses`                   | Anyone                        | Active clauses (`?includeDeleted=true` for all)                           |

The single-user endpoint is how the widget shows users their own status. Nobody else, admins included, can call it with another person's ORCID iD; admins use the bulk endpoints instead.

## Bulk read as an admin

```bash
TOKEN=$(curl -s -X POST https://cmp.example.org/admin-auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"…"}' | jq -r .access_token)

curl -H "Authorization: Bearer $TOKEN" \
  https://cmp.example.org/consent/share-with-apicuron
```

Admin tokens are valid for 12 hours. For automated jobs, prefer webhooks, which need no stored credentials on your side apart from the webhook secret.

## Reading a decision

```json
{
  "user": { "orcid": "0000-0002-1825-0097" },
  "clause": { "identifier": "share-with-apicuron", "name": "…", "description": "…" },
  "status": 1
}
```

| Result      | Meaning       | What to do                                          |
| ----------- | ------------- | --------------------------------------------------- |
| `status: 1` | Granted       | You may process the data for this clause's purpose. |
| `status: 0` | Revoked       | Stop processing, and exclude the data.              |
| HTTP `404`  | Never decided | Treat as **no consent**.                            |

## Freshness

Reads come from a projection of the event log that is updated asynchronously. A read sent within a few hundred milliseconds of a change can return the previous state.

The full list of endpoints is in the [REST API reference](/partners/reference/api/). Your instance also serves an interactive Swagger UI at `/api/docs`.
