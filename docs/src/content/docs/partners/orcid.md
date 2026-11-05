---
title: Register with ORCID
description: Create the ORCID application your CMP uses to sign users in.
---

Users prove who they are by signing in with ORCID, so each CMP instance needs its own ORCID application.

## 1. Create the application

1. Sign in at <https://orcid.org> with the account that should own the integration. An institutional account is best.
2. Open **Developer Tools** and register for the free **Public API**.
3. Fill in your resource's name, website and description. Users see these on the ORCID sign-in screen.
4. Under **Redirect URIs**, add exactly:

   ```
   https://cmp.example.org/api/orcid/oauth/callback
   ```

   Replace `cmp.example.org` with your backend's public hostname. This page receives the ORCID response and hands it back to the widget.

5. Save, then copy the **Client ID** and **Client secret**.

## 2. Configure the CMP

```dotenv
ORCID_CLIENT_ID=APP-XXXXXXXXXXXXXXXX
ORCID_CLIENT_SECRET=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
ORCID_REDIRECT_URI=https://cmp.example.org/api/orcid/oauth/callback
```

Restart the backend. You can check the settings with:

```bash
curl https://cmp.example.org/orcid/oauth/config
```

The response should show your client id and the callback URL.

## What the CMP requests from ORCID

The widget asks only for the `/authenticate` scope. This proves the user's ORCID iD, and the CMP never reads or writes the user's ORCID record. The CMP stores only the ORCID iD.

## Testing with the ORCID sandbox

ORCID runs a separate [sandbox](https://sandbox.orcid.org) for testing integrations, with its own accounts. To try the CMP before going live:

1. Create an account at <https://sandbox.orcid.org>. The sandbox only sends email to `mailinator.com` addresses, so register with one.
2. Register a sandbox application the same way as above. The redirect URI can be `http://localhost:3000/api/orcid/oauth/callback`.
3. Set:

   ```dotenv
   ORCID_SANDBOX=true
   ORCID_CLIENT_ID=<sandbox client id>
   ORCID_CLIENT_SECRET=<sandbox client secret>
   ```

:::caution
Never run a production instance with `ORCID_SANDBOX=true`. Sandbox ORCID iDs aren't real, so the consent records would be worthless.
:::

## Troubleshooting

| Symptom                                                          | Likely cause                                                                                           |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| The backend log warns "Sandbox mode inferred from ORCID_API_URL" | Older configuration: set `ORCID_SANDBOX=true` (or `false`) explicitly.                                 |
| ORCID shows "redirect_uri mismatch"                              | `ORCID_REDIRECT_URI` differs from the registered URI. Check the scheme, host, path and trailing slash. |
| The popup closes but the widget stays signed out                 | The browser blocked the popup, or your site's origin is not in `CORS_ORIGINS`.                         |
| "Failed to authenticate with ORCID"                              | Wrong client secret, or a sandbox application used with `ORCID_SANDBOX=false` (or the reverse).        |
