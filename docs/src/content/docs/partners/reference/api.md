---
title: REST API
description: All CMP API endpoints, with their access rules.
---

Every API path below is relative to **`/api`** (e.g. `POST /consent/grant` is `https://cmp.example.org/api/consent/grant`). Every instance serves an interactive Swagger UI at **`/api/docs`**. This page summarises the API.

## Versions

| Method | Path       | Access | Description                                                                                                            |
| ------ | ---------- | ------ | ---------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/version` | public | `{ version, apiVersion }`: the server release and the semver version of this API. See [Compatibility](#compatibility). |

## Authentication

The API issues HS256 JWTs signed with `JWT_SECRET`, valid for 12 hours. Send them as `Authorization: Bearer <token>`.

| Role         | Obtained from                                                           |
| ------------ | ----------------------------------------------------------------------- |
| `admin`      | `POST /admin-auth/login`                                                |
| `orcid_user` | `POST /orcid/oauth/exchange` after ORCID sign-in (the widget does this) |

## Consent

| Method | Path                         | Access            | Description                                                                           |
| ------ | ---------------------------- | ----------------- | ------------------------------------------------------------------------------------- |
| `POST` | `/consent/grant`             | orcid_user (self) | Grant consent. Body: `{ "orcidId", "clauseIdentifier" }`                              |
| `POST` | `/consent/revoke`            | orcid_user (self) | Revoke consent. Body: `{ "orcidId", "clauseIdentifier" }`                             |
| `GET`  | `/consent`                   | admin             | All users with their decisions                                                        |
| `GET`  | `/consent/:clause_id`        | admin             | Latest decision of every user on a clause: `{ data: [{ orcid, status, timestamp }] }` |
| `GET`  | `/consent/:clause_id/:orcid` | orcid_user (self) | One decision. `status` 1 = granted, 0 = revoked; `404` if none                        |

"Self" means the token's ORCID iD must equal the one in the body or path, otherwise the API returns `403`. Grant and revoke also check that the ORCID iD exists in the registry (`400` if not).

## Clauses

| Method   | Path                           | Access | Description                                             |
| -------- | ------------------------------ | ------ | ------------------------------------------------------- |
| `GET`    | `/clauses?includeDeleted=true` | public | List clauses                                            |
| `POST`   | `/clauses`                     | admin  | Create. Body: `{ "identifier", "name", "description" }` |
| `PUT`    | `/clauses/:identifier`         | admin  | Modify the name and/or description                      |
| `DELETE` | `/clauses/:identifier`         | admin  | Soft delete                                             |

## Webhooks

| Method   | Path                              | Access | Description                                                                                                                                                                                 |
| -------- | --------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/webhooks`                       | admin  | List endpoints                                                                                                                                                                              |
| `POST`   | `/webhooks`                       | admin  | Create. Body: `{ "url", "events"?: [...], "clauses"?: [...], "description"?, "enabled"? }`. `events` defaults to the two consent events. The response includes the secret, shown only once. |
| `PUT`    | `/webhooks/:id`                   | admin  | Update the URL, events, clauses or `enabled`                                                                                                                                                |
| `DELETE` | `/webhooks/:id`                   | admin  | Remove the endpoint and its delivery log                                                                                                                                                    |
| `POST`   | `/webhooks/:id/rotate-secret`     | admin  | Issue a new secret                                                                                                                                                                          |
| `POST`   | `/webhooks/:id/test`              | admin  | Send a `ping` event                                                                                                                                                                         |
| `GET`    | `/webhooks/:id/deliveries?limit=` | admin  | Delivery log, newest first (default 100, max 500)                                                                                                                                           |

## ORCID

| Method | Path                     | Access | Description                                                                  |
| ------ | ------------------------ | ------ | ---------------------------------------------------------------------------- |
| `GET`  | `/orcid/oauth/config`    | public | Client id, authorize URL, callback URL and sandbox flag (used by the widget) |
| `GET`  | `/orcid/oauth/callback`  | public | ORCID redirect target. It hands the code back to the widget popup.           |
| `POST` | `/orcid/oauth/exchange`  | public | `{ code, redirectUri }` → `{ access_token, orcid, name }`                    |
| `GET`  | `/orcid/verify/:orcidId` | public | Check that an ORCID iD exists                                                |
| `GET`  | `/orcid/search?query=`   | public | Proxy to the ORCID expanded search                                           |

## Admin authentication

| Method | Path                      | Access                   | Description                                   |
| ------ | ------------------------- | ------------------------ | --------------------------------------------- |
| `GET`  | `/admin-auth/needs-setup` | public                   | `{ needsSetup: boolean }`                     |
| `POST` | `/admin-auth/setup`       | public, first admin only | Create the first admin                        |
| `POST` | `/admin-auth/login`       | public                   | `{ username, password }` → `{ access_token }` |
| `GET`  | `/admin-auth/validate`    | admin                    | `{ valid: true }` if the token is valid       |

## Outside `/api`

| Path                    | Description                                                          |
| ----------------------- | -------------------------------------------------------------------- |
| `/`                     | The admin dashboard                                                  |
| `/widget/widget.js`     | The consent widget bundle, built from the same release as the server |
| `/widget/manifest.json` | `{ name, version, apiCompat, commit }` of the served widget          |

## Compatibility

`apiVersion` follows semver: it gains a minor version when endpoints are added and a major version when they change incompatibly. It is independent of the server release number.

The consent library and widget declare the range of `apiVersion` they support (`apiCompat`, e.g. `^1.0.0`). On start-up they read `GET /api/version` and log a console warning if the server is outside that range; the widget keeps working.

| Library / widget | Supported `apiVersion` |
| ---------------- | ---------------------- |
| 0.x – 1.x        | `^1.0.0`               |
