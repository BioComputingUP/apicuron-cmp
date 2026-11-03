# APICURON CMP – Admin dashboard

Angular 22 dashboard for CMP administrators: clauses, consent decisions, contributors and webhooks.

- User documentation: [`frontend/docs`](../docs) → *For administrators*.
- Contributor notes (Node version, scripts): root [`README.md`](../../README.md#development) and the `cmp-dashboard` skill in `.agents/skills`.

```bash
nvm use && npm ci
npm start        # http://localhost:4200, API at http://localhost:3000
npm test
```

Production image: `docker build --target prod .` (nginx). Set `API_URL` at runtime.
