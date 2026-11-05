---
title: Widget
description: Attributes, configuration properties and events of <ac-consent-gather>.
---

## Loading

```html
<script src="https://cmp.example.org/widget/widget.js" defer></script>
```

The bundle registers the custom elements and includes its own styles, so no CSS file is needed.

## `<ac-consent-gather>`

### Attributes

| Attribute           | Type                 | Default                          | Description                                                                                         |
| ------------------- | -------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------- |
| `clause-identifier` | string               | –                                | **Required.** The clause to collect consent for.                                                    |
| `api-url`           | URL                  | origin of the `widget.js` script | Base URL of the CMP backend (with trailing slash). Set it only when the script is hosted elsewhere. |
| `dark-mode`         | `"true"` / `"false"` | `"false"`                        | Dark colour scheme.                                                                                 |
| `disabled`          | boolean              | `false`                          | Disables the action buttons.                                                                        |

### `config` property

To set several options at once from JavaScript, use `element.config = { … }`:

| Key                  | Type    | Description                                                |
| -------------------- | ------- | ---------------------------------------------------------- |
| `apiUrl`             | string  | Same as `api-url`.                                         |
| `clause_identifier`  | string  | Same as `clause-identifier`.                               |
| `clause_name`        | string  | Fallback title, used if the clause can't be loaded.        |
| `clause_description` | string  | Fallback description.                                      |
| `tosUrl`             | string  | Link to your terms of service.                             |
| `privacyPolicyUrl`   | string  | Link to your privacy policy.                               |
| `darkMode`           | boolean | Same as `dark-mode`.                                       |
| `orcidClientId`      | string  | Advanced: overrides the client id the backend provides.    |
| `orcidRedirectUri`   | string  | Advanced: overrides the callback URL the backend provides. |

The `permission_identifier`, `permission_name` and `permission_description` keys are deprecated aliases of the `clause_*` keys.

### Events

| Event           | `detail`                                                                                       | Fired                                       |
| --------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `consent-event` | `{ orcid: string, clauseIdentifier: string, status: 'granted' \| 'revoked', timestamp: Date }` | After the backend accepts a grant or revoke |

The event bubbles and is `composed`, so it crosses the Shadow DOM boundary.

### Storage

The widget stores the user's ORCID session in `sessionStorage` under `apicuron_cmp_orcid_token` and `apicuron_cmp_orcid_user`.

## Versioning

The widget is released together with the Angular library under one version:

- `@biocomputingup/apicuron-consent` is the Angular 14+ library.
- `@biocomputingup/apicuron-consent-wc` is the prebuilt `widget.js`.

Each backend release pins one widget version, so `/widget/widget.js` always matches that backend's API.

`/widget/manifest.json` on your backend returns `{ name, version, apiCompat }` for the bundle it serves.

:::note[Before the first npm release]
The npm packages are not published yet (task `WIDGET-3`). See [Embed the widget](/partners/embed-widget/#quick-start) for how to serve a locally built widget in the meantime.
:::

## `<ac-apicuron-consent>` (deprecated)

This legacy element doesn't verify the user's ORCID identity. It will be removed, so don't use it.
