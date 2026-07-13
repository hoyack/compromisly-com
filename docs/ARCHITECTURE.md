# Architecture

Compromisly is a static, edge-first property. The isolated `dist/` package is Netlify-compatible and can also be served from Hoyack's K3s static edge. Semantic HTML and shared CSS render without client JavaScript; JavaScript is limited to mobile navigation, the current year, and privacy-minimized Plausible events.

FormSubmit handles checklist POSTs to `hello@hoyack.com`. The form includes explicit consent, source/offer tags, `_honey` and `bot-field` traps, a fixed success redirect, and no application database. FormSubmit activation and inbox delivery must be verified operationally.

Security posture: no authentication, cookies, application server, database, third-party embeds, or committed secrets. CSP restricts scripts and connections to self and Plausible, and form actions to self and FormSubmit. Framing, content sniffing, camera, microphone, and geolocation are disabled. External Calendly navigation uses `rel=noopener`.

Deployment must preserve DNS mail records and verify HTTPS, route-specific static content, asset content types, Plausible instrumentation, form delivery, monitoring, and rollback evidence.
