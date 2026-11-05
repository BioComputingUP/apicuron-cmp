---
title: Receive webhooks
description: Get signed notifications in your own systems whenever consent changes.
---

Webhooks are how your servers, and APICURON, learn about consent changes. Whenever a user grants or revokes consent, the CMP sends a signed `POST` to every registered endpoint that subscribes to that event.

## Register an endpoint

Webhooks are managed by an **administrator**, either on the dashboard's **Webhooks** page ([admin guide](/admins/webhooks/)) or through the admin API:

```bash
curl -X POST https://cmp.example.org/webhooks \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
        "url": "https://internal.my-resource.org/hooks/consent",
        "events": ["UserGrantedConsent", "UserRevokedConsent"]
      }'
```

The response includes a **secret** (shown only once). Store it in your receiver's configuration.

## Event types

| Event                | Sent when                 | Default |
| -------------------- | ------------------------- | ------- |
| `UserGrantedConsent` | A user grants consent     | ✓       |
| `UserRevokedConsent` | A user revokes consent    | ✓       |
| `ClauseCreated`      | An admin creates a clause | opt-in  |
| `ClauseModified`     | An admin edits a clause   | opt-in  |
| `ClauseDeleted`      | An admin deletes a clause | opt-in  |

## Request format

```http
POST /hooks/consent HTTP/1.1
Content-Type: application/json
X-CMP-Event: UserRevokedConsent
X-CMP-Delivery: 3f6c2a0e-1d7b-4f0e-9a51-9b8b6c1e2d44
X-CMP-Timestamp: 1767225600
X-CMP-Signature: sha256=8d1c0f...e7

{
  "id": "5b0f1c9e-6a1d-4c2b-8f3e-0e7d6a9b1c22",
  "type": "UserRevokedConsent",
  "occurredAt": "2026-11-03T10:15:00.000Z",
  "data": {
    "orcid": "0000-0002-1825-0097",
    "clauseIdentifier": "share-with-apicuron",
    "status": 0
  }
}
```

- `id` identifies the **event**, and stays the same across retries. Use it to dedupe.
- `X-CMP-Delivery` identifies the delivery of this event to your endpoint. It stays the same across retries.
- See [Events & webhook payloads](/partners/reference/events/) for the payload of each event type.

## Verify the signature

`X-CMP-Signature` is `sha256=` followed by the hex HMAC-SHA256 of `<X-CMP-Timestamp>.<raw request body>`, keyed with your webhook secret. Always verify it before trusting a request, and reject timestamps older than about 5 minutes.

**Node.js (Express)**

```js
import crypto from 'node:crypto';
import express from 'express';

const app = express();
app.post('/hooks/consent', express.raw({ type: 'application/json' }), (req, res) => {
  const ts = req.header('X-CMP-Timestamp');
  const expected =
    'sha256=' +
    crypto
      .createHmac('sha256', process.env.CMP_WEBHOOK_SECRET)
      .update(`${ts}.${req.body}`)
      .digest('hex');
  const given = req.header('X-CMP-Signature') ?? '';
  const ok =
    given.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!ok || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return res.sendStatus(401);

  const event = JSON.parse(req.body);
  // dedupe on event.id, then process
  res.sendStatus(204);
});
```

**Python (Flask)**

```python
import hmac, hashlib, os, time
from flask import Flask, request, abort

app = Flask(__name__)

@app.post("/hooks/consent")
def consent_hook():
    ts = request.headers.get("X-CMP-Timestamp", "")
    body = request.get_data()
    expected = "sha256=" + hmac.new(
        os.environ["CMP_WEBHOOK_SECRET"].encode(),
        f"{ts}.".encode() + body,
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(expected, request.headers.get("X-CMP-Signature", "")):
        abort(401)
    if abs(time.time() - int(ts)) > 300:
        abort(401)
    event = request.get_json()
    # dedupe on event["id"], then process
    return "", 204
```

## Delivery guarantees

- **At-least-once.** An event can arrive more than once, so dedupe on `id`.
- **Retries.** Any non-`2xx` response, a redirect, or a timeout (10 s) triggers a retry with exponential backoff (30 s, 1 min, 5 min, 15 min, 30 min, 1 h, 2 h, 4 h, 8 h, 8 h): 11 attempts over about 24 hours. After that the delivery is marked failed in the dashboard's delivery log.
- **First start.** Webhooks are only sent for events that happen after an endpoint is registered; past events are not replayed.
- **Ordering.** Events for the same clause are sent in order, but a retried event can arrive after a newer one. Compare `occurredAt`, or re-read the current state from the [query API](/partners/query-consent/) when order matters.
- Respond fast (with `2xx`) and do heavy work asynchronously.

## Handling a revocation

When you receive `UserRevokedConsent`, you must stop processing that contributor's data for the clause's purpose (GDPR Art. 7(3)). For example, stop including their contributions in exports to APICURON. See [Integrating with APICURON](/partners/apicuron/).
