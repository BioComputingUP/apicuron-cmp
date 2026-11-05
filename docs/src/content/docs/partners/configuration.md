---
title: Configuration
description: Environment variables for the CMP server.
---

All services read the `.env` file next to the Compose file. Start from `.env.example`.

## Server

| Variable                      | Required | Default                                | Description                                                                                                                                                                                                                    |
| ----------------------------- | -------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `JWT_SECRET`                  | **yes**  | –                                      | Signs the tokens issued to admins and ORCID users (HS256, valid for 12h). Use at least 32 random bytes.                                                                                                                        |
| `ORCID_CLIENT_ID`             | **yes**  | –                                      | Client id of your [ORCID application](/partners/orcid/).                                                                                                                                                                       |
| `ORCID_CLIENT_SECRET`         | **yes**  | –                                      | Client secret of your ORCID application.                                                                                                                                                                                       |
| `ORCID_REDIRECT_URI`          | **yes**  | –                                      | `https://<server>/api/orcid/oauth/callback`. Must match the URI registered on ORCID exactly.                                                                                                                                   |
| `ORCID_SANDBOX`               | no       | `false`                                | `true` uses the ORCID **sandbox** for sign-in and lookups. For testing only; see [ORCID sandbox](/partners/orcid/#testing-with-the-orcid-sandbox).                                                                             |
| `CORS_ORIGINS`                | **yes**  | –                                      | Comma-separated origins allowed to call the API: your website(s) hosting the widget. The dashboard is same-origin and needs no entry.                                                                                          |
| `DB_FILE_PATH`                | no       | `data/data.sqlite`                     | Location of the SQLite database, relative to the server's working directory. The folder is created if missing and also holds the WAL mode `-wal` and `-shm` files, so keep it on its own volume (`server-data` in production). |
| `KURRENTDB_CONNECTION_STRING` | no       | `kurrentdb://kurrentdb:2113?tls=false` | KurrentDB connection. The default matches the Compose service.                                                                                                                                                                 |
| `PORT`                        | no       | `3000`                                 | HTTP port of the API inside the container.                                                                                                                                                                                     |
| `ORCID_API_URL`               | no       | ORCID public API                       | Advanced: override the ORCID public API base URL (e.g. a proxy).                                                                                                                                                               |
| `WIDGET_DIR`                  | no       | `/app/widget` (in the image)           | Directory containing `widget.js`. The image sets it to the widget built with the release; override it only to serve a different build.                                                                                         |

## Dashboard

The dashboard is served by the server at `/` and calls the API at `/api` on the same origin, so it needs no configuration.

## Docker Compose (production)

| Variable      | Default                                      | Description                                               |
| ------------- | -------------------------------------------- | --------------------------------------------------------- |
| `CMP_VERSION` | `latest`                                     | Release of the server image to run, e.g. `1.0.0`. Pin it. |
| `SERVER_PORT` | `3000`                                       | Host port (bound to `127.0.0.1`) for the server.          |
| `CMP_IMAGE`   | `ghcr.io/biocomputingup/apicuron-cmp-server` | Image repository, e.g. a mirror or a locally built image. |

## Widget

The widget needs no server-side configuration. Load it from your server and it calls that server's `/api` by default. See [Embed the widget](/partners/embed-widget/).

## Example

```dotenv
JWT_SECRET=4f9c0b7e2a...   # openssl rand -hex 32
ORCID_CLIENT_ID=APP-XXXXXXXXXXXXXXXX
ORCID_CLIENT_SECRET=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
ORCID_REDIRECT_URI=https://cmp.example.org/api/orcid/oauth/callback
ORCID_SANDBOX=false
CORS_ORIGINS=https://www.my-resource.org
CMP_VERSION=1.0.0
```
