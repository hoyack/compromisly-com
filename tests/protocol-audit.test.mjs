import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('audit separates source signature validity from publishable contract coverage', async () => {
  assert.ok(fs.existsSync('scripts/audit-protocol-fixtures.mjs'), 'Fixture audit is not implemented yet');
  const { auditBundle } = await import('../scripts/audit-protocol-fixtures.mjs');
  const source = JSON.parse(fs.readFileSync('tests/fixtures/historical-worked-examples.json', 'utf8'));
  const result = auditBundle(source);
  assert.equal(result.receiptCount, 5);
  assert.equal(result.signaturesValid, 5);
  assert.equal(result.commitmentHashesValid, 2);
  assert.equal(result.contractReady, false);
  assert.ok(result.receipts.every(row => row.missingFields.includes('limitations')));
  assert.ok(result.receipts.every(row => row.missingFields.includes('capabilityTier')));
  assert.ok(result.missingOutcomes.includes('withdrawn'));
  assert.ok(result.missingReasonCodes.includes('CMP_TEXT_REJECTED'));
  const changed = structuredClone(source);
  changed.kDoubleAuction.receipt.result.price = '82.51';
  assert.equal(auditBundle(changed).signaturesValid, 4);
});
