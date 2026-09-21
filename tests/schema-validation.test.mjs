import test from 'node:test';
import assert from 'node:assert/strict';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import {schemas} from '../src/schemas.mjs';
import {readFileSync} from 'node:fs';
const ajv=new Ajv2020({strict:false});addFormats(ajv);const validate=ajv.compile(schemas.envelope);
const data=JSON.parse(readFileSync('tests/fixtures/historical-worked-examples.json','utf8')).kDoubleAuction.revealA.envelope;
test('decimal money is a string with literal decimal point, not float or wildcard',()=>{
 assert.ok(validate(data));for(const amount of [95,95.5,'95x00','95.0','-95.00']){const x=structuredClone(data);x.reservation.amount=amount;assert.equal(validate(x),false,String(amount));}
});
test('a settled reason cannot describe a no-deal outcome',()=>{
 const validateReceipt=ajv.compile(schemas.receipt);
 const r=JSON.parse(readFileSync('fixtures/publishable-v2/examples/receipt-kda-settled.json'));
 r.outcome='no_deal';r.receiptType='no_deal';r.result=null;
 assert.equal(validateReceipt(r),false);
});
