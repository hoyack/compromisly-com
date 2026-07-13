# Netlify deployment and rollback runbook

## Preflight
1. Review and approve the feature PR; keep it unmerged until CMO, CRO, and CTO gates are recorded.
2. Run `npm ci && npm run validate && npm run test:static` and Playwright against a preview.
3. Snapshot apex, `www`, MX, TXT, DKIM, and DMARC records. Never replace mail records.

## Deploy
1. Import `hoyack/compromisly-com` into Netlify with build command `npm run build` and publish directory `dist`.
2. Deploy a branch preview; test every route, headers, 404 behavior, form attributes, and mobile/desktop rendering.
3. Submit the checklist form through the preview or production UI. Verify Netlify records the submission and the intended delivery route works.
4. Configure apex and `www` only after DNS approval. Preserve MX/TXT/DKIM/DMARC.
5. Verify HTTP→HTTPS, trusted TLS, apex/www canonical behavior, security headers, robots, sitemap, and analytics.

## Monitoring
Monitor HTTPS availability and certificate expiry every five minutes; test the form monthly and after any configuration change. Alert the site owner on two consecutive failures.

## Rollback
Record the known-good deploy ID. In Netlify, publish the prior deploy, verify the homepage and form route, then revert DNS only if the platform rollback cannot recover service. Preserve the DNS snapshot and incident evidence.
