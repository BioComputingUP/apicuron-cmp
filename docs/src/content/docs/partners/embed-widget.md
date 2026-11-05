---
title: Embed the consent widget
description: Add <ac-consent-gather> to your website so users can grant or revoke consent with their ORCID account.
---

`<ac-consent-gather>` is a standard **Web Component**. It works on any page, whatever your stack: plain HTML, Django or Rails templates, React, Vue. It renders inside a Shadow DOM, so your CSS doesn't affect it. If your site is built with Angular 14 or later, you can use the [Angular library](#angular-library) instead.

## What the user sees

1. The clause's **name and description**, loaded from your CMP, with links to your terms of service and privacy policy.
2. **Connect with ORCID**, which opens an ORCID sign-in popup. No password is shared with your site.
3. Their current status: _granted_, _revoked_ or _not yet decided_.
4. **Grant consent** / **Revoke consent**, and **Disconnect** to sign out.

## Quick start

Your CMP server serves the widget script itself, so it always matches the API version:

```html
<script src="https://cmp.example.org/widget/widget.js" defer></script>

<ac-consent-gather clause-identifier="share-with-apicuron"></ac-consent-gather>
```

That's it. The widget calls the API of the server it was loaded from (`<origin>/api/`). `clause-identifier` must match a clause your administrators created. Use one element per clause.

Also add your site's origin (e.g. `https://www.my-resource.org`) to the server's `CORS_ORIGINS` setting.

## Options

```html
<ac-consent-gather clause-identifier="share-with-apicuron" dark-mode="true"> </ac-consent-gather>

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

Prefer the **same version** as your CMP server (`GET /api/version`). Set `apiUrl` to your server's API, e.g. `https://cmp.example.org/api/`. If the server's API version is outside the range the library supports, it logs a console warning; see [Compatibility](/partners/reference/api/#compatibility).

## Privacy notes

- The widget keeps the user's ORCID session in `sessionStorage`, so it ends when the tab is closed.
- It requests only the ORCID `/authenticate` scope.
- The sign-in uses an OAuth `state` parameter, and the widget only accepts the response from its own popup on your CMP's callback page.
- Browsers must allow the ORCID popup. Most do, because it opens on a click.

## Deprecated: `<ac-apicuron-consent>`

The bundle still registers the older `<ac-apicuron-consent>`, which accepts a typed-in ORCID iD without signing in. It does not prove the user's identity, so it isn't suitable for collecting consent. It will be removed; use `<ac-consent-gather>` instead.
