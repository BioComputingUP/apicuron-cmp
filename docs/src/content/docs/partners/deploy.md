---
title: Deploy
description: Run the CMP in production on your own infrastructure with Docker Compose.
---

A CMP deployment is two containers behind your own reverse proxy.

| Service     | Image                                        | Exposed                                                   |
| ----------- | -------------------------------------------- | --------------------------------------------------------- |
| `server`    | `ghcr.io/biocomputingup/apicuron-cmp-server` | Through the reverse proxy, e.g. `https://cmp.example.org` |
| `kurrentdb` | `kurrentplatform/kurrentdb`                  | **Never.** Internal Docker network only.                  |

The `server` image serves everything from one origin:

| Path                | What                                            |
| ------------------- | ----------------------------------------------- |
| `/`                 | The admin dashboard                             |
| `/api/…`            | The REST API (Swagger UI at `/api/docs`)        |
| `/widget/widget.js` | The consent widget, built from the same release |

## Prerequisites

- A Linux host (amd64) with Docker and the Compose plugin
- One DNS name, e.g. `cmp.example.org`
- A reverse proxy that terminates TLS (Caddy, nginx, Traefik…)
- An [ORCID application](/partners/orcid/)

## 1. Get the deployment files

Download the Compose file and the configuration template of the release you deploy (here `v1.0.0`; see the [releases](https://github.com/BioComputingUP/apicuron-cmp/releases)):

```bash
mkdir apicuron-cmp && cd apicuron-cmp
V=v1.0.0
curl -fsSLO https://raw.githubusercontent.com/BioComputingUP/apicuron-cmp/$V/docker-compose.prod.yml
curl -fsSL -o .env https://raw.githubusercontent.com/BioComputingUP/apicuron-cmp/$V/.env.example
```

## 2. Configure

Edit `.env`. At a minimum, set:

```dotenv
CMP_VERSION=1.0.0
JWT_SECRET=<output of: openssl rand -hex 32>
ORCID_CLIENT_ID=APP-XXXXXXXXXXXXXXXX
ORCID_CLIENT_SECRET=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
ORCID_REDIRECT_URI=https://cmp.example.org/api/orcid/oauth/callback
CORS_ORIGINS=https://www.my-resource.org
```

`CORS_ORIGINS` lists the websites that embed the widget. The dashboard is served from the same origin as the API, so it needs no entry. All options are listed in [Configuration](/partners/configuration/).

## 3. Start

```bash
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml logs -f server
```

The server waits for KurrentDB to report healthy, then runs the SQLite migrations automatically. It is published on `127.0.0.1:3000` only (change with `SERVER_PORT`), so it is reachable only through your reverse proxy.

## 4. Put it behind your reverse proxy

Example using Caddy, which obtains TLS certificates automatically:

```txt
cmp.example.org {
    reverse_proxy localhost:3000
}
```

Check that `https://cmp.example.org/` (dashboard), `https://cmp.example.org/api/version` and `https://cmp.example.org/widget/widget.js` all respond.

## 5. Create the first admin

Follow [Create the first admin](/partners/first-admin/).

## Data and backups

| Volume           | Contents                                                                                                                                                        | Back up?                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `kurrentdb-data` | The event log, which is your **audit trail**                                                                                                                    | **Yes.** This is the source of truth.                                                                    |
| `server-data`    | SQLite database: the clause and consent read model, plus **admin accounts, webhook endpoints and their secrets**, the delivery log and subscription checkpoints | **Yes.** Clauses and consent decisions are rebuilt from events, but admin accounts and webhooks are not. |

Back up both volumes regularly, and store the copies somewhere the CMP host can't modify.

The SQLite database runs in WAL mode, so recent writes may still sit in the `data.sqlite-wal` file next to it. Don't copy `data.sqlite` alone while the server is running. Either stop the server first and copy the whole `server-data` volume, or take a consistent online snapshot:

```bash
docker compose -f docker-compose.prod.yml exec server \
  node -e "new (require('better-sqlite3'))('data/data.sqlite').exec(\"VACUUM INTO 'data/backup.sqlite'\")"
docker compose -f docker-compose.prod.yml cp server:/app/data/backup.sqlite ./cmp-backup-$(date +%F).sqlite
docker compose -f docker-compose.prod.yml exec server rm data/backup.sqlite
```

If the clause and consent tables are ever corrupted, the projector can rebuild them from KurrentDB. Restore the SQLite backup to keep admin accounts and webhooks. Deleting the file also deletes them, and the dashboard then asks for a new first admin.

## Upgrading

Read the release notes, set `CMP_VERSION` to the new release in `.env`, then:

```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

To roll back, set the previous `CMP_VERSION` and run the same commands. The widget is built into the image, so `/widget/widget.js` always matches the API it talks to. Subscriptions resume from their saved position after a restart: consent changes made while the server was down are still projected and sent to webhooks.

## Security checklist

- [ ] KurrentDB has no published ports.
- [ ] `JWT_SECRET` is long and random. The server refuses to start without it.
- [ ] `CORS_ORIGINS` lists only the websites embedding the widget.
- [ ] TLS is enabled on the public hostname.
- [ ] `CMP_VERSION` is pinned to a release (not `latest`).
- [ ] Backups of the KurrentDB and SQLite volumes are tested.
