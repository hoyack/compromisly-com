// Diagnostic source audit, not the browser verifier or a publication waiver.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash, createPublicKey, verify } from 'node:crypto';

const PUBLIC_KEY = { kty: 'OKP', crv: 'Ed25519', x: 'D-nRXX0rwxJBkvgbRW2W_BDPrJEN3QZuRH5Kg3hcuAs' };
const KEY_ID = 'cmp-preview-demo-ed25519-1';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// Constrained integer-only encoder for the retained CTO vectors.
export function canonical(value) {
  if (typeof value === 'number' && !Number.isSafeInteger(value)) throw new Error('Integer-only profile');
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
}

export function auditBundle(bundle) {
  const key = createPublicKey({ key: PUBLIC_KEY, format: 'jwk' });
  const receipts = Object.entries(bundle).filter(([, value]) => value && typeof value === 'object' && value.receipt)
    .map(([name, { receipt }]) => {
      const { verification, ...body } = receipt;
      const bytes = Buffer.from(canonical(body), 'utf8');
      const signature = verification?.signature;
      const signatureValid = verification?.keyId === KEY_ID && verification?.alg === 'ed25519-jcs-v1' &&
        typeof signature === 'string' && /^ed25519:[A-Za-z0-9_-]{86}$/.test(signature) &&
        verify(null, bytes, key, Buffer.from(signature.slice('ed25519:'.length), 'base64url'));
      const missingFields = [];
      if (!Array.isArray(body.limitations) || body.limitations.length === 0) missingFields.push('limitations');
      if (body.capabilityTier !== 'demo') missingFields.push('capabilityTier');
      if (body.reputationEligible !== false) missingFields.push('reputationEligible');
      return { name, receiptId: receipt.receiptId, outcome: receipt.outcome, reasonCode: receipt.reasonCode,
        signedBodySha256: sha256(bytes), signatureValid, missingFields,
        demoTrustFlagsValid: verification?.preview === true && verification?.productionTrusted === false };
    });
  const commitments = ['A', 'B'].map(party => {
    const exact = bundle.kDoubleAuction['commitPreimage' + party + '_jcs'];
    const canonicalBytesMatch = canonical(JSON.parse(exact)) === exact;
    return { party, canonicalBytesMatch, hashMatches: canonicalBytesMatch &&
      'sha256:' + sha256(exact) === bundle.kDoubleAuction['commitment' + party] };
  });
  const missingOutcomes = ['settled', 'no_deal', 'expired', 'withdrawn'].filter(outcome => !receipts.some(row => row.outcome === outcome));
  const missingReasonCodes = ['CMP_SETTLED', 'CMP_NO_OVERLAP', 'CMP_EXPIRED_COMMIT_WINDOW', 'CMP_EXPIRED_REVEAL_WINDOW', 'CMP_WITHDRAWN', 'CMP_TEXT_REJECTED']
    .filter(code => !receipts.some(row => row.reasonCode === code));
  return { protocol: bundle.protocol, sourceAttachmentId: '3b786197-e33e-439e-8986-5ac0026c2edc',
    receiptCount: receipts.length, signaturesValid: receipts.filter(row => row.signatureValid).length,
    commitmentHashesValid: commitments.filter(row => row.hashMatches).length, receipts, commitments,
    missingOutcomes, missingReasonCodes,
    contractReady: receipts.length > 0 && receipts.every(row => row.signatureValid && row.demoTrustFlagsValid && row.missingFields.length === 0) &&
      commitments.every(row => row.hashMatches) && missingOutcomes.length === 0 && missingReasonCodes.length === 0,
    scope: 'Source bundle audit only. Not full schema validation, browser verification, or CTO acceptance. Do not alter signed bodies in place.' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const file = process.argv[2] || 'tests/fixtures/historical-worked-examples.json';
  const bytes = fs.readFileSync(file);
  const report = { sourceSha256: sha256(bytes), ...auditBundle(JSON.parse(bytes)) };
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  if (process.argv.includes('--require-contract-ready') && !report.contractReady) process.exitCode = 1;
}
