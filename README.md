# Compromisly

Compromisly is a static, Netlify-ready MVP for negotiation preparation: scripts, checklists, and decision tools for founders, managers, and operators.

## Product brief

- Audience: founders, managers, and operators preparing for high-stakes conversations.
- Problem: people often enter conversations without naming their desired outcome, trade-offs, or boundary.
- Positioning: a calm preflight for a hard conversation — clearer than generic advice, lighter than a consultant, and designed for the minutes before the meeting.
- Primary CTA: download the free 20-minute negotiation prep sheet.
- Conversion event: `prep_sheet_download` (manual/host analytics event to wire before launch).
- Revenue hypothesis: a one-time field kit around $39, followed by workshops or team facilitation only if demand is demonstrated.

## Site map

- `/` — marketing homepage, free worksheet CTA, founding-list form
- `/toolkit/` — available and planned products
- `/about/` — concept brief, positioning, content pillars, revenue hypothesis
- `/downloads/compromisly-negotiation-prep.md` — free worksheet
- `/privacy/`, `/terms/`, `/disclosure/`, `/corrections/` — trust and governance pages
- `/success/` — Netlify Forms thank-you page
- `/404.html` — branded not-found page

## Local preview

This is plain HTML/CSS/JS. No package install is required.

```bash
python3 -m http.server 8765
```

Then open `http://localhost:8765/`.

## Deploy to Netlify

1. Create or connect the `hoyack/compromisly-com` repository in Netlify.
2. Set the publish directory to `.`. `netlify.toml` already defines this.
3. Keep form detection enabled. The HTML includes Netlify Forms markup and a honeypot field.
4. Add the production domain and verify HTTPS.
5. Configure the analytics provider only after the provider, privacy copy, and event names are approved.
6. Submit both forms once in production and confirm they appear in Netlify Forms.

No DNS or mail records are managed by this repository. Preserve existing MX, TXT, DKIM, and DMARC records when configuring the web host.

## Environment names

The static site has no required runtime secrets. See `.env.example` for names reserved for deployment tooling. Never commit values.

## Verification checklist

- Run the local HTTP smoke test and broken-link checker described in `docs/deployment-runbook.md`.
- Check `/`, `/toolkit/`, `/about/`, legal pages, sitemap, robots, and a random 404 route.
- Test keyboard focus, mobile navigation, form required fields, honeypot behavior, reduced motion, and 320px/768px/1440px layouts.
- Use the generated asset only from `assets/compromisly-og.webp`; provenance is in `docs/asset-provenance.md`.
- Before launch, wire approved analytics and confirm the privacy note matches the final configuration.

## Branch / review

Work lives on `feat/compromisly-mvp` and should be reviewed in an open pull request before merge. See `docs/cto-handoff.md` and `docs/cro-requirements.md` for handoff gates.
