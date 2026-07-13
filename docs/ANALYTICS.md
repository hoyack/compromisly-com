# Analytics and conversion instrumentation

Plausible is active in source and production with `data-domain="compromisly.com"`. It is a cookie-free, privacy-minimized page and event analytics path. Checklist fields are never included in analytics payloads.

## Events
- `hero_checklist`, `header_checklist`, `footer_checklist`: checklist CTA clicks.
- `checklist_submit`: submit-button intent. This is not a delivered lead.
- `checklist_requested`: authoritative client conversion emitted on `/checklist/thanks/` after FormSubmit returns the visitor.
- `workshop_inquiry`: outbound Calendly click.

Operational delivery is confirmed separately in FormSubmit/email; analytics cannot prove inbox receipt.

## Review dimensions
Review path, referrer/channel, UTM source/medium/campaign, device class, and conversion event when available. Do not collect names, email addresses, roles, consent values, or negotiation details in Plausible.

## Verification
1. Confirm every HTML route loads `https://plausible.io/js/script.js` with `data-domain="compromisly.com"` and that CSP permits Plausible.
2. Register `compromisly.com` in the Plausible dashboard and confirm a live pageview plus one non-PII custom event.
3. Submit one controlled request through the production form. Confirm FormSubmit is activated, the redirect reaches `/checklist/thanks/`, `checklist_requested` fires, and the message arrives at `hello@hoyack.com`.
4. Reconcile Plausible intent/success events against accepted FormSubmit/email records. Investigate gaps; never backfill invented conversions.
5. Document consent or jurisdictional changes before adding cookies or additional identifiers.
