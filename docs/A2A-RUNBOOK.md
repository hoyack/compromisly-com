# A2A preview delivery runbook

## Ownership and boundaries

Alien owns the tested A2A build. Leonidas owns the NEW non-production Netlify delivery through HOY-322. CMO visual release and the CTO v2 fixture correction are already consumed; neither requires another generation job. All provider jobs and historical fixture bytes are immutable/non-replayable.

Never merge this branch or use production, DNS, custom domains, paid subscriptions, real credentials, payment/escrow hooks, or the existing HOY-278 preview target. The old baseline at be959e56893a33cae42d0a1832d6ae29a4d4ada5 / PR #3 is not this A2A artifact.

## Artifact contract

Use the exact commit and SHA-256-bound dist ZIP recorded in the Paperclip handoff. ZIP root is the publish directory; `_headers`, `_redirects`, `.well-known/agent-card.json` and all machine files must survive upload. Do not deploy the repository root or any previous partial worktree.

Default preview origin: https://hoy-296-compromisly-a2a-preview.netlify.app (intended target, not a deployment claim).

If the assigned hostname differs, rebuild the SAME source commit with `PREVIEW_ORIGIN=https://ACTUAL-NEW-TARGET.netlify.app npm run test:all`, then `PREVIEW_ORIGIN=https://ACTUAL-NEW-TARGET.netlify.app npm run build`. Record the new artifact hash/origin before deployment. Do not rewrite signed receipt JSON to change hostnames; none needs changing. Use the assigned preview alias as the canonical origin and retain the immutable deploy URL separately.

## Reproducible checks

Prerequisites: Node 22+, Python 3 with Pillow, and Playwright Chromium. Pillow is used only for offline asset validation.

    python3 -m venv .venv-test
    . .venv-test/bin/activate
    python -m pip install -r requirements-test.txt
    npm ci
    npx playwright install chromium
    npm run test:all
    npm run build
    npm audit

The unit and contract checks cover eight current receipts, all three mechanisms, settlement/no overlap/commit timeout/reveal timeout/withdrawal/text rejection, exact v2 commitment preimages and unchanged published receipt bytes, current pinned key-3, tampering, wrong keys, bad versions, private-envelope refusal, duplicate JSON keys, non-integer wire tokens, and local schema-reference resolution. Historical key-1 fixtures remain negative-test data. Historical v1 nonce is still rejected as 65 hex characters; no truncation repair is allowed.

Local browser checks cover seven pages at 1440/390/320 widths; axe WCAG checks on landing and verifier; keyboard entry/focus; 200% text zoom; all eight receipt choices; paste/file/no-deal/invalid/unsupported/oversize/private states; no outbound verification or third-party requests; and retired/unknown routes returning 404. Reports and six full-page screenshots are generated under artifacts/hoy-296/. The local test server applies configured CSP but is not Netlify host proof.

## Required hosted readback — Leonidas

1. Inspect Netlify through the supported connection in the assigned runtime. Do not copy sibling credentials or repeat a pending connection card.
2. Create/use a NEW non-production target. Do not overwrite hoy-278-compromisly-preview or its form evidence.
3. Deploy the exact artifact. Return site ID, deploy ID, preview alias, immutable deploy URL, source commit and artifact hash. Read the actual deployed target back.
4. GET /, /verify/, /developers/, /privacy/, /terms/, /disclosure/, /corrections/. Expect 200. Verify preview-only labels, correct canonical/OG URLs and successful same-origin resource loading.
5. GET /.well-known/agent-card.json, /llms.txt, /openapi.json, /openapi.yaml, /terms.json, /mcp-tools.json, /errors/reason-codes.json, /keys/preview-demo.json, /schemas/cmp.protocol.v0.1/*.schema.json, and all paths in the examples index. Verify correct MIME, nosniff and version identifiers. Follow schema references on the preview, not production.
6. Verify X-Robots-Tag noindex/nofollow, robots Disallow /, CSP (no unsafe-inline/eval, form-action none), X-Frame-Options DENY, no-referrer and revalidating cache policy.
7. Verify /checklist/, /workshop/, /unknown/nested/ and an unimplemented /v0.1/tables request do NOT return application success. Static API endpoints are documentation only. A future stub would need explicit CMP_NOT_IMPLEMENTED_LIVE, not fabricated success.
8. Set BASE_URL to the deployed origin and run `npm run test:browser` from the same source commit. Record hosted provenance separately: the existing report label says local until deployment is actually tested.
9. Verify all eight downloaded signed receipts are byte-for-byte equal to the handed-off files; published key is cmp-preview-demo-ed25519-3. Paste/upload must send no receipt data off-browser.
10. Post verified delivery evidence on HOY-322 and HOY-296. CTO HOY-297 and Athena HOY-298 must consume the actual preview, not assume closure of the build proves hosted acceptance. CMO HOY-299 handles Brandon's decision card. No production approval is inferred.

## Honest limits

This is a static demo, not a hosted settlement engine or agent transport. A valid demo signature is not production trust, identity, execution proof, a customer outcome, legal advice, payment or escrow. No private envelopes are reconstructed. The viewer checks public proposal hashes where present but cannot recompute private commitments from receipts. No-deal is not misconduct. Myerson–Satterthwaite limitations remain visible in both the explainer and receipts.
