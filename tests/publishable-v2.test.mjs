import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {createHash, createPublicKey, verify} from 'node:crypto';
import {canonicalize, verifyReceipt} from '../src/receipt-verifier.mjs';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import {schemas} from '../src/schemas.mjs';
const root='fixtures/publishable-v2';
const read=p=>JSON.parse(readFileSync(root+'/'+p));
const hash=bytes=>'sha256:'+createHash('sha256').update(bytes).digest('hex');

test('publishable-v2 uses exact corrected vectors and eight unchanged signed receipts',async()=>{
 const k=read('build-input.json').kDoubleAuction;
 const key=read('keys/preview-demo.json');
 assert.equal(key.keyId,'cmp-preview-demo-ed25519-3');
 assert.equal(createHash('sha256').update(readFileSync(root+'/keys/preview-demo.json')).digest('hex'),'42296fad0885eea2bbea11d3f6f9123d3274f7a7a47cc02c866ce54da64d538c');
 const ajv=new Ajv2020({strict:false});addFormats(ajv);
 for(const s of Object.values(schemas))ajv.addSchema(s);
 for(const party of ['A','B']){
  const preimage=k[`commitPreimage${party}_jcs`], body=JSON.parse(preimage);
  assert.equal(canonicalize(body),preimage);
  assert.equal(ajv.getSchema(schemas.reveal.$id)(body),true);
  assert.match(body.blindingNonce,/^[0-9a-f]{64}$/);
  assert.equal(body.tableId,k.receipt.tableId);assert.equal(body.mechanism,k.receipt.mechanism);
  assert.equal(hash(preimage),k['commitment'+party]);
  assert.equal(k['commit'+party].commitment,k.receipt.commitments[party]);
 }
 assert.equal(k.commitmentB,'sha256:1abc36e3946aaaa24461cbf1d1a4ce9f370975dd6295e6407f58512e19489a80');
 const malformed=JSON.parse(k.commitPreimageB_jcs);
 malformed.blindingNonce='91e0d1c2b3a495867564738291a0b1c2d3e4f5061728394a5b6c7d8e9f0011234';
 assert.equal(ajv.getSchema(schemas.reveal.$id)(malformed),false,'historical 65-hex token stays invalid');
 const names=readdirSync(root+'/examples').filter(n=>n.startsWith('receipt-'));
 assert.equal(names.length,8);const ids=new Set(),reasons=new Set();
 for(const name of names){
  const r=read('examples/'+name), {verification,...body}=r;ids.add(r.receiptId);reasons.add(r.reasonCode);
  assert.equal(verify(null,Buffer.from(canonicalize(body)),createPublicKey({key:verification.publicKey,format:'jwk'}),Buffer.from(verification.signature.slice(8),'base64url')),true,name);
  assert.equal((await verifyReceipt(JSON.stringify(r))).state,'valid-preview',name);
  assert.deepEqual(readFileSync('dist/examples/cmp.protocol.v0.1/publishable-v2/'+name),readFileSync(root+'/examples/'+name),'published receipt bytes unchanged');
 }
 assert.equal(ids.size,8);
 assert.deepEqual([...reasons].sort(),['CMP_SETTLED','CMP_NO_OVERLAP','CMP_EXPIRED_COMMIT_WINDOW','CMP_EXPIRED_REVEAL_WINDOW','CMP_WITHDRAWN','CMP_TEXT_REJECTED'].sort());
 const historical=JSON.parse(readFileSync('tests/fixtures/historical-worked-examples.json'));
 assert.equal((await verifyReceipt(JSON.stringify(historical.kDoubleAuction.receipt))).state,'invalid','historical demo key is not a currently trusted preview key');
});

test('all published schema IDs and references resolve on this preview, not production',()=>{
 const api=JSON.parse(readFileSync('dist/openapi.json'));
 const origin=api.servers[0].url;
 const walk=value=>{
  if(!value||typeof value!=='object')return;
  for(const [key,child] of Object.entries(value)){
   if(key==='$ref'||key==='$id'){
    const u=new URL(child,origin);assert.equal(u.origin,origin,child);
    assert.ok(readFileSync('dist'+u.pathname).length,child);
   }else walk(child);
  }
 };
 walk(api);
 for(const name of Object.keys(schemas))walk(JSON.parse(readFileSync(`dist/schemas/cmp.protocol.v0.1/${name}.schema.json`)));
});
