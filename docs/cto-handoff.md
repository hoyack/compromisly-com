# CTO deployment handoff

## Architecture

- Plain static HTML, one shared CSS file, one small progressive-enhancement JS file.
- Netlify is the intended host via `netlify.toml`; no server runtime or database.
- Netlify Forms handles approved lead and correction form submissions.
- No application secrets or API keys are required by the site.

## Security and privacy

- CSP, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy` are configured in `netlify.toml`.
- Forms use required fields plus a hidden honeypot. Do not add a third-party form vendor without review.
- No analytics vendor is enabled by default; the event contract is documented and excludes PII/free-text.
- Preserve all existing domain email records. Do not change MX, TXT, DKIM, or DMARC while configuring the web host.

## Performance / accessibility

- Hero image has explicit dimensions, WebP delivery, and `fetchpriority="high"`.
- No UI framework or runtime bundle.
- Semantic headings, skip link, focus states, keyboard nav, descriptive alt text, and reduced-motion behavior are included.
- Verify 320px, 768px, and 1440px layouts before approval.

## Deployment handoff

1. Connect `hoyack/compromisly-com` to Netlify.
2. Publish root `.` and attach the production domain.
3. Verify HTTPS, 200 for known pages, and 404 for an unknown route.
4. Submit both forms and confirm Netlify receives them.
5. Configure approved analytics only after privacy review.
6. Capture the final production URL and one desktop/mobile screenshot for the issue record.
7. Review the PR before merge; this branch is not a merge authorization.

## Rollback

Rollback is a Git revert to the last approved commit or a Netlify deploy rollback. Keep the previous deploy available until forms, DNS, and HTTPS are reverified.

## Open review gates

- CMO: copy/visual review and CTA iteration.
- CRO: conversion event wiring and offer test plan.
- COO: production URL, analytics, owner/cadence, monitoring, and rollback evidence.
