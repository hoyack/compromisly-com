import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import YAML from 'yaml';
test('built discovery leads to schema-valid, honestly labeled machine artifacts',()=>{
 assert.ok(existsSync('dist/.well-known/agent-card.json'),'agent card is published');
 const read=p=>JSON.parse(readFileSync('dist'+p,'utf8'));
 const card=read('/.well-known/agent-card.json');
 assert.deepEqual(card.supportedInterfaces,[]);assert.deepEqual(card.security,[]);assert.equal(card.capabilities.streaming,false);
 const api=read('/openapi.json');assert.deepEqual(YAML.parse(readFileSync('dist/openapi.yaml','utf8')),api);
 assert.match(api.info.description,/Myerson/);assert.match(api.info.description,/not live/i);assert.equal(Object.keys(api.paths).length,7);
 const ajv=new Ajv2020({strict:false,allErrors:true});addFormats(ajv);
 const index=read('/examples/cmp.protocol.v0.1/index.json');
 for(const name of ['receipt','commit','reveal','envelope','error','grant','open-table'])ajv.addSchema(read(`/schemas/cmp.protocol.v0.1/${name}.schema.json`),name);
 assert.equal(index.receipts.length,8);
 for(const row of [...index.receipts,...index.other])assert.equal(ajv.getSchema(row.schema)(read(row.url)),true,`${row.url}: ${JSON.stringify(ajv.getSchema(row.schema).errors)}`);
 for(const [path,ops] of Object.entries(api.paths))for(const [method,op] of Object.entries(ops)){
  assert.match(op.description,/not live/i);
  if(method==='post')assert.ok(op.parameters.some(p=>p.name==='Idempotency-Key'));
 }
 for(const path of ['/.well-known/agent-card.json','/openapi.json','/openapi.yaml','/terms.json','/keys/preview-demo.json','/errors/reason-codes.json','/mcp-tools.json'])assert.ok(readFileSync('dist/llms.txt','utf8').includes(path));
 assert.equal(read('/terms.json').capabilityTier,'demo');assert.equal(read('/keys/preview-demo.json').keyId,'cmp-preview-demo-ed25519-3');
});
