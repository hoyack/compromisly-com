# Compromisly A2A protocol preview

Non-production implementation for HOY-296: static protocol artifacts, a trust explainer, and local receipt verification. No live negotiation engine, MCP/A2A transport, credential issuer, analytics, forms, payments, escrow or reputation ledger.

## Release boundary

CMO visual release is satisfied: approved hero cobbles-b, OG thin-card-a, and no-deal-only lattice-B. CTO publishable-v2 resolves the historical malformed nonce with new signed fixtures and demo key-3. Historical signed bytes remain unchanged and outside the published site.

This branch is for an unmerged PR and a NEW non-production Netlify preview only. Leonidas owns deployment through HOY-322 after the exact tested commit/build handoff. Local tests do not prove hosting. Do not overwrite the HOY-278 preview, merge, deploy production, change DNS, or activate payments. CTO/Athena/Board gates HOY-297/298/299 remain downstream.

## Build and verify

Prerequisites: Node 22+, Python 3, and Pillow (for the image-integrity gate). Install Pillow in your Python environment with `python3 -m pip install Pillow` if absent. No Python code runs on the hosted site.

    npm ci
    npx playwright install chromium
    npm run test:all
    npm run build
    npm run serve

Open http://127.0.0.1:4173/. The server binds loopback and serves only dist, not source or working documents. Node 22 or newer is required for the test runner and Web Crypto support.

`npm run build` includes the machine-contract gate. `npm run test:all` builds and runs HTML validation, verifier/security tests, fixture/schema tests, link/asset checks, and local Playwright/axe checks at 1440, 390 and 320 widths. `build:draft` alone is not a release acceptance check.

## Source layout

- src/pages.mjs / a2a.css: semantic human pages and self-hosted Plex typography.
- src/receipt-verifier.mjs: bounded JSON profile, schema, pinned Ed25519 key-3, privacy checks and public proposal hashes. It does not reconstruct private envelopes or certify a mechanism run.
- src/schemas.mjs: JSON Schema 2020-12. AJV compiles to a standalone validator; browser code does not require eval/unsafe-eval.
- src/machine-artifacts.mjs: discovery, OpenAPI, MCP documentation, terms and unchanged signed receipt files. Published schema IDs and references use the assigned preview origin.
- fixtures/publishable-v2/: curated public synthetic inputs. Private keys are neither present nor needed. The build never copies this directory wholesale.
- tests/fixtures/: historical synthetic negative-test data, excluded from dist and never presented as currently valid examples.
- src/headers / redirects: hosting policies carried inside dist.
- assets/a2a/: approved derivatives. Source hashes, exact slot/alt/crop restrictions and processing provenance are in docs/HOY-296-APPROVED-ASSETS.json and docs/HOY-296-OG-DERIVATIVE.json.
- docs/A2A-RUNBOOK.md: deploy and hosted-verification handoff.
- docs/contracts/ and local readiness/audit files: ignored working references, not part of the public source or build.

Old root HTML, scripts/main.js, styles/main.css, prior product docs, and legacy tests/site.test.mjs, static.test.mjs and netlify.test.mjs are historical baseline source. They are deliberately NOT copied to dist or run as the A2A contract. HOY-278 / PR #3 evidence remains unchanged. Do not serve the repository root as the new product.

## Preview origin

The default `https://hoy-296-compromisly-a2a-preview.netlify.app` is an intended new preview target, not evidence that it exists. Set PREVIEW_ORIGIN to the actual assigned non-production origin before building if it differs. Production/custom-domain origins are rejected. Canonicals, OpenAPI servers, schema references, social URLs and llms.txt derive from this origin.

No analytics is enabled. Receipt paste/upload verification stays in the browser; only explicit example loading fetches a same-origin static file. Public preview hosting may retain ordinary request metadata. Do not paste sensitive real-world data into a demonstration.
