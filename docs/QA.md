# QA evidence

Initial verification: July 12, 2026. One-command browser-runner and route-fallback regression coverage updated July 13, 2026 on branch `feat/production-mvp`.

## Automated checks

- `npm run validate`: passed all 11 public HTML routes plus the custom 404 page.
- `npm run test:static`: validates locked title/H1, primary CTA, Calendly UTM, legal boundary, Plausible on all pages, spam-protected FormSubmit fields, conversion mapping, canonical metadata, one-H1 rule, local links, deploy isolation, a noindexed 404, real Netlify catch-all semantics, and required handoff docs.
- `npm run test:all`: passed from a clean one-command runner; built the isolated `dist/` artifact, validated all source contracts, then started an ephemeral local server and browser-tested the generated artifact with no manual server prerequisite.
- Browser verification passed all 11 public generated-artifact routes at 1440×900 and 390×844; route-specific H1s, mobile navigation, form controls, horizontal overflow, guarded conversion behavior, custom unknown-route 404 behavior, and zero browser-console errors were verified. The route-specific assertions reject SPA fallback responses.
- `npm audit --audit-level=high`: zero known vulnerabilities.
- Lighthouse against the local artifact: 100 Performance / 100 Accessibility / 100 Best Practices / 100 SEO.

## Visual review

- Desktop screenshot: `docs/screenshots/home-desktop.png` (1440×3592)
- Mobile screenshot: `docs/screenshots/home-mobile.png` (390×4424)
- Both were visually inspected for clipping, overflow, broken hierarchy, unreadable controls, and responsive defects; none found.
- Slop diagnostic: 0/10. The design uses a deliberate Decide/Learn dossier composition with no gradients, generic feature-tile grid, blur, monument stats, icon toppers, default center stack, or wrong-surface composition.

## Preview and production gates

- Temporary Cloudflare review URL: `https://compromisly-preview.warp-paradox.workers.dev`
- `BASE_URL=https://compromisly-preview.warp-paradox.workers.dev npm test`: passed all 11 routes at desktop/mobile with menu, form controls, overflow, and zero console errors.
- Preview isolation: homepage and checklist returned HTTPS 200 with trusted TLS; `.git/config`, `docs/QA.md`, `package.json`, `.env.example`, and `scripts/build.mjs` returned 404.

Production cutover, distinct routes, Plausible snippet, FormSubmit wiring, DNS/MX-TXT preservation, trusted HTTPS, monitoring, rollback, and screenshots are evidenced in Paperclip. Operational board follow-up remains: activate FormSubmit for `hello@hoyack.com`, confirm one inbox delivery, and register `compromisly.com` in the Plausible dashboard.
