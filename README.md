# Compromisly

Production-ready static MVP for [compromisly.com](https://compromisly.com): negotiation-prep scripts, checklists, and workshop inquiry routing for founders and managers.

## Run

```bash
npm ci
npm run serve
```

In another shell:

```bash
npm run validate
npm run test:static
npm test
```

`npm test` expects the local server at `http://127.0.0.1:4173`; override with `BASE_URL` for a preview.

## Architecture

Plain semantic HTML, shared CSS and minimal JavaScript. `npm run build` creates an isolated `dist/` artifact; Netlify publishes only that directory. The checklist uses Netlify Forms with a honeypot and explicit consent. No secrets are required. `PUBLIC_ANALYTICS_DOMAIN` is a name-only deployment placeholder; analytics is not enabled until the approved provider snippet is deployed and verified.

## Boundaries

Compromisly is educational and commercial, but is not legal advice, a law firm, attorney advertising, or a mediation marketplace. Future paid templates, sponsors, and assessment software are labeled as hypotheses until available.

See `docs/` for concept, CRO, analytics, content operations, assets, QA, architecture, deployment, and review handoff.
