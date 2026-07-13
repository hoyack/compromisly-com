# QA evidence

Verified July 12, 2026 on branch `feat/production-mvp`.

## Automated checks

- `npm run validate`: passed all 11 HTML routes.
- `npm run test:static`: passed locked title/H1, primary CTA, Calendly UTM, legal boundary, spam-protected Netlify form attributes, canonical metadata, one-H1 rule, local links, deploy isolation, and required handoff docs.
- `npm run build`: generated 17 deployable files in `dist/`; docs, tests, screenshots, environment examples, package metadata, Netlify config, and source-only build script were absent.
- `BASE_URL=http://127.0.0.1:4387 npm test`: passed all 11 generated-artifact routes at 1440×900 and 390×844; mobile navigation, form controls, horizontal overflow, and zero browser-console errors verified.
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

Netlify form delivery, approved analytics, DNS/MX-TXT-DKIM-DMARC preservation, trusted production HTTPS, monitoring, rollback proof, and final production screenshots remain CTO deployment gates.
