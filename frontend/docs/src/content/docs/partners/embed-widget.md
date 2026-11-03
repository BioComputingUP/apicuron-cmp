---
title: Embed the consent widget
description: Add <ac-consent-gather> to your website so users can grant or revoke consent with their ORCID account.
---

`<ac-consent-gather>` is a standard **Web Component**. It works on any page, whatever your stack: plain HTML, Django or Rails templates, React, Vue. It renders inside a Shadow DOM, so your CSS doesn't affect it. If your site is built with Angular 14 or later, you can use the [Angular library](#angular-library) instead.

## What the user sees

1. The clause's **name and description**, loaded from your CMP, with links to your terms of service and privacy policy.
2. **Connect with ORCID**, which opens an ORCID sign-in popup. No password is shared with your site.
3. Their current status: *granted*, *revoked* or *not yet decided*.
4. **Grant consent** / **Revoke consent**, and **Disconnect** to sign out.

## Quick start

Your CMP backend serves the widget script itself, so it always matches the API version:

```html
<script src="https://cmp.example.org/widget/widget.js" defer></script>

<ac-consent-gather clause-identifier="share-with-apicuron"></ac-consent-gather>
```

That's it. The widget calls the backend it was loaded from. `clause-identifier` must match a clause your administrators created. Use one element per clause.

Also add your site's origin (e.g. `https://www.my-resource.org`) to the backend's `CORS_ORIGINS` setting.

:::note[Before the first npm release]
`@biocomputingup/apicuron-consent-wc` is not published to npm yet (task `WIDGET-3`). Until it is, the backend only serves the widget if you build it and point the backend at it: run `npm run build:wc` in `frontend/consent-lib`, then mount `frontend/consent-lib/packages/apicuron-consent-wc` and set `WIDGET_DIR` (the volume is pre-written, commented out, in `docker-compose.prod.yml`). Check with `curl https://cmp.example.org/widget/manifest.json`.
:::

## Options

```html
<ac-consent-gather
  clause-identifier="share-with-apicuron"
  dark-mode="true">
</ac-consent-gather>

<script>
  document.querySelector('ac-consent-gather').config = {
    clause_identifier: 'share-with-apicuron',
    tosUrl: 'https://www.my-resource.org/terms',
    privacyPolicyUrl: 'https://www.my-resource.org/privacy',
  };
</script>
```

All attributes and options are listed in the [Widget reference](/partners/reference/widget/).

## Reacting in the page

When the user grants or revokes consent, the widget dispatches a `consent-event`. The event crosses the Shadow DOM boundary, so you can listen on `document`:

```js
document.addEventListener('consent-event', (e) => {
  const { orcid, clauseIdentifier, status } = e.detail; // status: 'granted' | 'revoked'
  showBanner(`Thanks! Your choice (${status}) was recorded.`);
});
```

:::danger[The browser is not your source of truth]
Use this event to update your UI only. Your servers should learn about consent from [webhooks](/partners/webhooks/), which are signed and retried, or from the [query API](/partners/query-consent/).
:::

## Angular library

If your site is built with Angular (version 14 or later), install the component library:

```bash
npm install @biocomputingup/apicuron-consent
```

Use the **same version** as your CMP backend. Your backend reports its widget version at `/widget/manifest.json`.

:::note[Before the first npm release]
`@biocomputingup/apicuron-consent` is not published yet (task `WIDGET-3`). Until then, build it with `npm run build:lib` in `frontend/consent-lib` and install `dist/apicuron-consent` from the file system.
:::

## Privacy notes

- The widget keeps the user's ORCID session in `sessionStorage`, so it ends when the tab is closed.
- It requests only the ORCID `/authenticate` scope.
- The sign-in uses an OAuth `state` parameter, and the widget only accepts the response from its own popup on your CMP's callback page.
- Browsers must allow the ORCID popup. Most do, because it opens on a click.

## Deprecated: `<ac-apicuron-consent>`

The bundle still registers the older `<ac-apicuron-consent>`, which accepts a typed-in ORCID iD without signing in. It does not prove the user's identity, so it isn't suitable for collecting consent. It will be removed; use `<ac-consent-gather>` instead.
