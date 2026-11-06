# consent-lib

Angular 14 workspace for the APICURON consent widget. It contains three projects:

- `projects/apicuron-consent`: the Angular library, published as `@biocomputingup/apicuron-consent`.
- `projects/apicuron-consent-wc`: the `<ac-consent-gather>` web component, published as `@biocomputingup/apicuron-consent-wc` and served by the CMP server at `/widget/widget.js`.
- `src/`: the demo app used during development.

## Builds and tests (Docker)

Angular 14 needs Node 16, so lint, tests and builds run in `Dockerfile`. From the repository root:

```bash
npm run lib:check   # lint + Karma tests
npm run lib:build   # library, web component and demo into consent-lib/dist/out/{lib,wc,demo}
npm run lib:npm -- install <pkg>   # run npm (8, Node 16) in the container, e.g. to update the lockfile
```

## Local development

```bash
nvm use && npm ci
npm start           # demo app on :4200, library compiled from source, Tailwind in watch mode
```

The demo app imports the library from source (`tsconfig.json` `paths`), so no library build or `npm link` is needed.

| Script                                | Purpose                                                                             |
| ------------------------------------- | ----------------------------------------------------------------------------------- |
| `npm run build`                       | Library, web component and demo                                                     |
| `npm run build:lib`                   | Angular library into `dist/apicuron-consent/`                                       |
| `npm run build:wc`                    | Web component into `packages/apicuron-consent-wc/` (`build:wc:dev` for a dev build) |
| `npm run build:demo`                  | Demo app into `dist/consent-widget/`                                                |
| `npm run serve:demo`                  | Serve `projects/apicuron-consent-wc/demo/` with the built widget                    |
| `npm test` / `npm run test:ci`        | Karma tests in watch mode / once in headless Chrome                                 |
| `npm run lint` / `npm run lint:check` | ESLint (fix / check)                                                                |

Every `build:*` script first runs `build:css`, which regenerates the library's Tailwind stylesheet `projects/apicuron-consent/styles.css`. That file is tracked because the components reference it in `styleUrls`.
