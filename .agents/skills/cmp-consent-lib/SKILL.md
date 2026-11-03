---
name: cmp-consent-lib
description: Development guidelines for the apicuron-cmp Angular 14 consent widget library, its Web Component build and npm packaging. Use this skill ONLY when working in the `frontend/consent-lib` directory.
---

# CMP Consent Widget (consent-lib)

> [!TIP]
> When working on Angular code in this library, also load the `angular-developer` skill (keep Angular 14 APIs: NgModules, `@Input`/`@Output`, no signals).

## 1. Node Version Requirement
`lts/gallium` (Node.js 16), specified in `/frontend/consent-lib/.nvmrc`. Run `nvm use` in `/frontend/consent-lib`.

## 2. Structure (`angular.json` projects)
- `apicuron-consent`: the component library (`projects/apicuron-consent`), published as **`@biocomputingup/apicuron-consent`** (Angular ≥ 14.2).
- `apicuron-consent-wc`: Angular Elements wrapper registering the custom elements:
  - `<ac-consent-gather>` (`OrcidConsentGatherComponent`) — **the supported widget**, one element per clause, ORCID OAuth sign-in.
  - `<ac-apicuron-consent>` (`ApicuronConsentComponent`) — **deprecated** (no ORCID identity proof), kept for backwards compatibility.
- `consent-widget`: demo app in `src/app`.
- `packages/apicuron-consent-wc`: publishable package **`@biocomputingup/apicuron-consent-wc`** containing the generated `widget.js` + `manifest.json` (not committed).

## 3. Backend contract
- `POST consent/grant` / `consent/revoke` with `{ orcidId, clauseIdentifier }` and the ORCID JWT.
- `GET consent/:clause/:orcid` with the ORCID JWT (self access only).
- The API URL defaults to the origin of the `widget.js` script (`CMP_DEFAULT_API_URL`, set in `projects/apicuron-consent-wc/src/main.ts`); `api-url` / `config.apiUrl` override it.

## 4. Scripts
- `npm run build:lib` — ng-packagr build + Tailwind styles
- `npm run build:wc` — library + **production** web component → `scripts/build.js` writes `packages/apicuron-consent-wc/{widget.js,manifest.json}` with the library version (`build:wc:dev` for a development build)
- `npm run watch:app` — library + Tailwind watch + demo app
- `npm run serve:demo` — serves `projects/apicuron-consent-wc/demo/` (uses the built `widget.js`)
- `npm run test:lib` — Karma (set `CHROME_BIN` if needed)

## 5. Releasing
The library version in `projects/apicuron-consent/package.json` is the single source of truth. Push a tag `consent-lib-vX.Y.Z` → `.github/workflows/release-consent-lib.yml` tests, builds and publishes both packages with that version. Then bump the pinned `@biocomputingup/apicuron-consent-wc` dependency in `/backend/package.json`.

## 6. Development Flow
Changes to the UI or consent logic must work both in the Angular library and the Web Component. Write tests for new components/services. The UI must let users explicitly grant or revoke consent.
