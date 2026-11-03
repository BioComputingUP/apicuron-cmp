---
title: Create the first admin
description: Create the initial administrator account from the dashboard or the command line.
---

A fresh CMP has no administrators. Create one using either method.

## Option A: dashboard setup page (recommended)

1. Open the dashboard, e.g. `https://cmp-admin.example.org`.
2. Because no admin exists yet, you are redirected to **Initial setup**.
3. Choose a username and a strong password.

Once the first admin exists, the setup page is permanently disabled.

:::caution
Until the first admin is created, **anyone** who reaches the dashboard can complete the setup. Do it right after deploying, or use option B before you make the dashboard public.
:::

## Option B: command line

Run the interactive command inside the backend container:

```bash
docker compose -f docker-compose.prod.yml exec backend npm run create-admin
```

It asks for a username and password (twice). Use the same command to add **more administrators** later.

:::note[Coming soon]
`npm run create-admin` and support for adding more admins are being added (task `CONF-3`). In current builds, run `npx tsx src/cli.ts create-admin` in the backend container. It only works while no admin exists.
:::

## Next

Hand the dashboard over to your administrators, and point them to the [administrator guide](/admins/getting-started/).
