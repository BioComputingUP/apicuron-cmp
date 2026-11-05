---
title: Deploy
description: Run the CMP in production on your own infrastructure with Docker Compose.
---

A CMP deployment is three containers behind your own reverse proxy.

| Service     | Image                          | Exposed                                                         |
| ----------- | ------------------------------ | --------------------------------------------------------------- |
| `backend`   | CMP backend (`node dist/main`) | Through the reverse proxy, e.g. `https://cmp.example.org`       |
| `dashboard` | Static dashboard on nginx      | Through the reverse proxy, e.g. `https://cmp-admin.example.org` |
| `kurrentdb` | `kurrentplatform/kurrentdb`    | **Never.** Internal Docker network only.                        |

## Prerequisites

- A Linux host with Docker and the Compose plugin
- Two DNS names: one for the API and one for the dashboard
- A reverse proxy that terminates TLS (Caddy, nginx, Traefik…)
- An [ORCID application](/partners/orcid/)

## 1. Get the deployment files

```bash
git clone https://github.com/BioComputingUP/apicuron-cmp.git
cd apicuron-cmp
cp .env.example .env
```

## 2. Configure

Edit `.env`. At a minimum, set:

```dotenv
JWT_SECRET=<output of: openssl rand -hex 32>
ORCID_CLIENT_ID=APP-XXXXXXXXXXXXXXXX
ORCID_CLIENT_SECRET=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
ORCID_REDIRECT_URI=https://cmp.example.org/orcid/oauth/callback
CORS_ORIGINS=https://www.my-resource.org,https://cmp-admin.example.org
API_URL=https://cmp.example.org
```

All options are listed in [Configuration](/partners/configuration/).

## 3. Start

```bash
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml logs -f backend
```

The images are built locally from the repository. The backend waits for KurrentDB to report healthy, then runs the SQLite migrations automatically. The backend and dashboard are published on `127.0.0.1:3000` and `127.0.0.1:8080` only (change with `BACKEND_PORT` / `DASHBOARD_PORT`), so they are reachable only through your reverse proxy.

:::note[Before the first npm release]
`@biocomputingup/apicuron-consent-wc` is not published to npm yet (task `WIDGET-3`). Until it is, the backend only serves the widget if you build it and point the backend at it: run `npm run build:wc` in `frontend/consent-lib`, then mount `frontend/consent-lib/packages/apicuron-consent-wc` and set `WIDGET_DIR` (the volume is pre-written, commented out, in `docker-compose.prod.yml`). Check with `curl https://cmp.example.org/widget/manifest.json`.
:::

## 4. Put it behind your reverse proxy

Example using Caddy, which obtains TLS certificates automatically:

```txt
cmp.example.org {
    reverse_proxy localhost:3000
}

cmp-admin.example.org {
    reverse_proxy localhost:8080
}
```

Check that `https://cmp.example.org/docs` (Swagger) and `https://cmp.example.org/widget/widget.js` both respond.

## 5. Create the first admin

Follow [Create the first admin](/partners/first-admin/).

## Data and backups

| Volume           | Contents                                                                                                                                                        | Back up?                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `kurrentdb-data` | The event log, which is your **audit trail**                                                                                                                    | **Yes.** This is the source of truth.                                                                    |
| `backend-data`   | SQLite database: the clause and consent read model, plus **admin accounts, webhook endpoints and their secrets**, the delivery log and subscription checkpoints | **Yes.** Clauses and consent decisions are rebuilt from events, but admin accounts and webhooks are not. |

Back up both volumes regularly, and store the copies somewhere the CMP host can't modify.

The SQLite database runs in WAL mode, so recent writes may still sit in the `data.sqlite-wal` file next to it. Don't copy `data.sqlite` alone while the backend is running. Either stop the backend first and copy the whole `backend-data` volume, or take a consistent online snapshot:

```bash
docker compose -f docker-compose.prod.yml exec backend \
  node -e "new (require('better-sqlite3'))('data/data.sqlite').exec(\"VACUUM INTO 'data/backup.sqlite'\")"
docker compose -f docker-compose.prod.yml cp backend:/app/data/backup.sqlite ./cmp-backup-$(date +%F).sqlite
docker compose -f docker-compose.prod.yml exec backend rm data/backup.sqlite
```

If the clause and consent tables are ever corrupted, the projector can rebuild them from KurrentDB. Restore the SQLite backup to keep admin accounts and webhooks. Deleting the file also deletes them, and the dashboard then asks for a new first admin.

## Upgrading

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

The backend pins the widget package version, so `/widget/widget.js` always matches the API it talks to. Subscriptions resume from their saved position after a restart: consent changes made while the backend was down are still projected and sent to webhooks.

## Security checklist

- [ ] KurrentDB has no published ports.
- [ ] `JWT_SECRET` is long and random. The backend refuses to start without it.
- [ ] `CORS_ORIGINS` lists only your website and dashboard origins.
- [ ] TLS is enabled on both public hostnames.
- [ ] Backups of the KurrentDB and SQLite volumes are tested.
