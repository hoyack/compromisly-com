# Analytics and content loop

## Analytics plan

The MVP intentionally ships without a vendor script. Before enabling one, approve the provider, data processing terms, retention, and the final privacy language.

Recommended minimum event contract:

| Event | Trigger | Properties | Do not send |
| --- | --- | --- | --- |
| `prep_sheet_download` | worksheet link activated | `page_path` | worksheet answers, email |
| `founding_list_submit` | form success | `page_path` | name, email, free-text context |
| `correction_request_submit` | correction form success | `page_path` | correction details |
| `field_kit_interest_click` | planned offer CTA | `page_path` | user identity |

Use aggregate counts and page paths only unless a future, reviewed data policy says otherwise.

## Content sources

- anonymized patterns from form submissions;
- owner-written examples and worksheets;
- public, reputable sources on communication and negotiation when they add factual context;
- workshop questions, with permission and identifying details removed.

Do not publish private customer stories, screenshots, or quotes without written permission.

## Cadence

- Weekly: one field note or one practical prompt.
- Monthly: one refreshed worksheet section or new checklist based on repeated questions.
- Quarterly: review top downloads, stale pages, search intent, and whether the revenue hypothesis still holds.

## Templates

Each field note should contain:

1. the situation in one paragraph;
2. the preparation mistake or tension;
3. one usable prompt or sentence;
4. one boundary or follow-up action;
5. a link to the relevant worksheet;
6. source and update date if external facts are used.

## Approval points

- CMO: voice, claims, editorial usefulness, and CTA clarity before publishing.
- CRO: ICP fit, offer framing, event contract, and distribution hypothesis.
- CTO: accessibility, performance, security headers, form handling, and deployability.
- COO: owner, cadence, analytics access, monitoring, and rollback evidence.

## Freshness metrics

Track monthly:

- days since each content item was reviewed;
- percentage of pages with an explicit update date where relevant;
- broken-link count;
- worksheet downloads and repeat use signals;
- correction requests and median time to review;
- list unsubscribes / spam complaints after any email send.
