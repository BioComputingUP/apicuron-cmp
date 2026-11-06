---
name: cmp-consent-lib
description: Development guidelines for the apicuron-cmp Angular 14 consent widget library, its Web Component build and npm packaging. Use this skill ONLY when working in the `consent-lib` directory.
---

# CMP Consent Widget (consent-lib)

> [!TIP]
> When working on Angular code in this library, also load the `angular-developer` skill (keep Angular 14 APIs: NgModules, `@Input`/`@Output`, no signals).

## 1. Node Version Requirement

`lts/gallium` (Node.js 16), specified in `/consent-lib/.nvmrc`. Builds and tests run in `consent-lib/Dockerfile` (targets `check`, `lib`, `wc`, `demo`); from the root use `npm run lib:check` and `npm run lib:build`. For interactive work, run `nvm use` in `/consent-lib`. ESLint is angular-eslint 14 (`.eslintrc.json`, ESLint 8). Prettier uses no trailing commas here because Angular 14 templates reject them.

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
- The API URL defaults to `<origin of widget.js>/api/` (`CMP_DEFAULT_API_URL`, set in `projects/apicuron-consent-wc/src/main.ts`); `api-url` / `config.apiUrl` override it.
- `ApiCompatService` checks `GET <apiUrl>version` once per API URL against `API_COMPAT` (`src/lib/version.ts`, semver range, matched by `util/semver.ts`) and only warns. Raise `API_COMPAT` when the library starts using newer endpoints.

## 4. Scripts

Angular 14 needs Node 16: the authoritative builds run in `Dockerfile` (`npm run lib:check` / `lib:build` from the repo root). Locally (`nvm use`):

- `npm start` — demo app (library compiled from source via `tsconfig` `paths`) + Tailwind watch
- `npm run build` — `build:lib` + `build:wc` + `build:demo`; each `build:*` runs `build:css` first (Tailwind → tracked `projects/apicuron-consent/styles.css`, used by component `styleUrls`)
- `npm run build:lib` — ng-packagr build → `dist/apicuron-consent/`
- `npm run build:wc` — **production** web component → `scripts/build.js` writes `packages/apicuron-consent-wc/{widget.js,manifest.json}` with the library version (`build:wc:dev` for a development build)
- `npm run serve:demo` — serves `projects/apicuron-consent-wc/demo/` (uses the built `widget.js`)
- `npm test` / `npm run test:ci` — Karma watch / headless once (`ChromeHeadlessCI`; set `CHROME_BIN` if needed)

## 5. Releasing

Versions are managed by release-please for the whole repository (`release-please-config.json` bumps `projects/apicuron-consent/package.json`; `scripts/build.js` copies it to the `-wc` package). Merging the release PR publishes both packages from `.github/workflows/release.yml` via npm trusted publishing. Do not edit versions by hand.

## 6. Development Flow

Changes to the UI or consent logic must work both in the Angular library and the Web Component. Write tests for new components/services. The UI must let users explicitly grant or revoke consent.
