# Analytics and conversion instrumentation

No analytics provider is active in source by default. CTO may add approved Plausible instrumentation at deploy time and must update the privacy notice if behavior changes.

## Events
- `hero_checklist`, `header_checklist`, `footer_checklist`: checklist CTA clicks
- `checklist_submit`: submit-button intent; Netlify success is the authoritative conversion
- `workshop_inquiry`: outbound Calendly click

## Required dimensions
Path, referrer/channel, UTM source/medium/campaign, device class, and conversion event. Do not collect negotiation details in analytics.

## Verification
Use browser network tools to confirm the analytics request, test one Netlify form through the production UI, confirm the record and delivery, and compare analytics events against Netlify submissions. Document consent or jurisdictional changes before adding cookies.
