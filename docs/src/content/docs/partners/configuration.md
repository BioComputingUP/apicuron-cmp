---
title: Configuration
description: Environment variables for the CMP backend and dashboard.
---

All services read the `.env` file next to the Compose file. Start from `.env.example`.

## Backend

| Variable                      | Required | Default                                | Description                                                                                                                                                                                                                      |
| ----------------------------- | -------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `JWT_SECRET`                  | **yes**  | –                                      | Signs the tokens issued to admins and ORCID users (HS256, valid for 12h). Use at least 32 random bytes.                                                                                                                          |
| `ORCID_CLIENT_ID`             | **yes**  | –                                      | Client id of your [ORCID application](/partners/orcid/).                                                                                                                                                                         |
| `ORCID_CLIENT_SECRET`         | **yes**  | –                                      | Client secret of your ORCID application.                                                                                                                                                                                         |
| `ORCID_REDIRECT_URI`          | **yes**  | –                                      | `https://<backend>/orcid/oauth/callback`. Must match the URI registered on ORCID exactly.                                                                                                                                        |
| `ORCID_SANDBOX`               | no       | `false`                                | `true` uses the ORCID **sandbox** for sign-in and lookups. For testing only; see [ORCID sandbox](/partners/orcid/#testing-with-the-orcid-sandbox).                                                                               |
| `CORS_ORIGINS`                | **yes**  | –                                      | Comma-separated origins allowed to call the API: your website(s) hosting the widget, and the dashboard.                                                                                                                          |
| `DB_FILE_PATH`                | no       | `data/data.sqlite`                     | Location of the SQLite database, relative to the backend's working directory. The folder is created if missing and also holds the WAL mode `-wal` and `-shm` files, so keep it on its own volume (`backend-data` in production). |
| `KURRENTDB_CONNECTION_STRING` | no       | `kurrentdb://kurrentdb:2113?tls=false` | KurrentDB connection. The default matches the Compose service.                                                                                                                                                                   |
| `PORT`                        | no       | `3000`                                 | HTTP port of the API inside the container.                                                                                                                                                                                       |
| `ORCID_API_URL`               | no       | ORCID public API                       | Advanced: override the ORCID public API base URL (e.g. a proxy).                                                                                                                                                                 |
| `WIDGET_DIR`                  | no       | the installed widget package           | Directory containing `widget.js`, to serve a locally built widget.                                                                                                                                                               |

## Dashboard

| Variable       | Required | Description                                                                                                                                                                    |
| -------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `API_URL`      | **yes**  | Public URL of the backend, e.g. `https://cmp.example.org`. When the container starts, the value is written to `/config.json`, so one dashboard image works for any deployment. |
| `SAFETY_DELAY` | no       | Milliseconds the dashboard waits before refreshing lists after a change (default `300`).                                                                                       |

## Docker Compose (production)

| Variable         | Default | Description                                         |
| ---------------- | ------- | --------------------------------------------------- |
| `BACKEND_PORT`   | `3000`  | Host port (bound to `127.0.0.1`) for the backend.   |
| `DASHBOARD_PORT` | `8080`  | Host port (bound to `127.0.0.1`) for the dashboard. |

## Widget

The widget needs no server-side configuration. Load it from your backend and it calls that same backend by default. See [Embed the widget](/partners/embed-widget/).

## Example

```dotenv
JWT_SECRET=4f9c0b7e2a...   # openssl rand -hex 32
ORCID_CLIENT_ID=APP-XXXXXXXXXXXXXXXX
ORCID_CLIENT_SECRET=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
ORCID_REDIRECT_URI=https://cmp.example.org/orcid/oauth/callback
ORCID_SANDBOX=false
CORS_ORIGINS=https://www.my-resource.org,https://cmp-admin.example.org
API_URL=https://cmp.example.org
```
