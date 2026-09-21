# Static edge deployment and rollback runbook

## Prerequisites
- Approved PR and known commit SHA
- Clean `npm ci && npm run test:all`
- DNS snapshot for apex, `www`, MX, TXT, DKIM, and DMARC
- Approved analytics domain and lead inbox

## Build
Run `npm ci && npm run test:all`. Deploy only `dist/`; never publish the repository root.

## Netlify path
1. Import `hoyack/compromisly-com` with build command `npm run build` and publish directory `dist`.
2. Deploy the feature branch preview and verify all routes, headers, 404 behavior, assets, mobile/desktop rendering, and the same-origin Netlify Forms action.
3. Configure apex and `www` only after DNS approval. Preserve MX/TXT/DKIM/DMARC.

## K3s static-edge fallback
Package the verified `dist/` directory, record its SHA-256, and deploy it as an immutable static revision. Preserve the prior revision for rollback. Do not rewrite DNS mail records. Nginx must use `try_files $uri $uri/ =404` with `error_page 404 /404.html`; never rewrite unknown paths to `/index.html`.

## Production verification
1. Verify apex and `www` HTTPS, canonical redirects, and certificate trust.
2. Verify every route has its expected H1 and distinct body; CSS and JavaScript return correct content types rather than an HTML fallback. A unique unknown route and source-only probes must return HTTP 404 with the noindexed custom page.
3. Confirm the Plausible script/domain and CSP on sampled routes. Register the site in the dashboard and verify one pageview/event.
4. Submit one controlled checklist request. Confirm Netlify Forms activation, `/checklist/thanks/` redirect, inbox delivery to `hello@hoyack.com`, source/offer tags, and the declared bot-field honeypot.
5. Confirm uptime/TLS monitoring, record screenshots, and attach evidence to the owning issue.

## Rollback
Record the known-good deploy ID or K3s revision. Republish the prior Netlify deploy or roll back the static workload, then re-run route, asset, analytics, form, and HTTPS checks. Revert DNS only if platform rollback cannot recover service; preserve the DNS snapshot and incident evidence.

## HOY-266 release gate — no production deploy authorized
Enable automatic form detection in the approved Netlify site, then deploy only a non-production branch preview from the reviewed SHA. Verify detected form names and fields; submit uniquely tagged synthetic test data on that Netlify-hosted URL; record submission IDs and dashboard/API readback, final success URL, and notification/fulfillment evidence separately. A local HTTP 200, HTML contract, or success-page visit is not acceptance proof.

Do not use the K3s static fallback above for this branch without a separately reviewed POST backend. Netlify Forms storage alone does not implement newsletter confirmation/enrollment or checklist delivery. CTO owns hosting and form detection; Growth/Revenue Operations owns fulfillment.
