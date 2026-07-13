# Compromisly

Production-ready static MVP for [compromisly.com](https://compromisly.com): negotiation-prep scripts, checklists, and workshop inquiry routing for founders and managers.

## Run and verify

```bash
npm ci
npx playwright install chromium
npm run test:all
```

`npm run test:all` builds the isolated `dist/` artifact, validates source HTML and static contracts, then starts an ephemeral local server and browser-tests the generated artifact. No manually started server is required. Use `npm run serve` for interactive local review, or set `BASE_URL` to test a deployed preview or production URL.

## Architecture

Plain semantic HTML, shared CSS and minimal JavaScript. `npm run build` creates an isolated `dist/` artifact; Netlify publishes only that directory. The checklist uses Netlify Forms with a honeypot and explicit consent. No secrets are required. `PUBLIC_ANALYTICS_DOMAIN` is a name-only deployment placeholder; analytics is not enabled until the approved provider snippet is deployed and verified.

## Boundaries

Compromisly is educational and commercial, but is not legal advice, a law firm, attorney advertising, or a mediation marketplace. Future paid templates, sponsors, and assessment software are labeled as hypotheses until available.

See `docs/` for concept, CRO, analytics, content operations, assets, QA, architecture, deployment, and review handoff.
