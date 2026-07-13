# Architecture and security

Static, edge-first Netlify property. Semantic HTML and shared CSS render without client JavaScript; JavaScript is limited to mobile navigation, current year, and optional privacy-conscious analytics events. Netlify Forms handles checklist submissions.

Security posture: no application server, database, authentication, cookies, third-party embeds, or committed secrets. CSP restricts resources and form action; framing, content sniffing, camera, microphone, and geolocation are disabled. External Calendly navigation uses `rel=noopener`. Form abuse controls include honeypot, required consent, and Netlify's platform controls.

The generated `dist/` directory is the only publish artifact. It excludes `.git`, environment examples, docs, tests, screenshots, package metadata, and source-only build scripts. Deployment review must verify those paths remain unavailable in preview and production.
