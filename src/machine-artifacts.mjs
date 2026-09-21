import {readFile,writeFile,mkdir,cp,readdir} from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import {schemas as sourceSchemas,protocol,uuid} from './schemas.mjs';
export const fixtureRoot='fixtures/publishable-v2';
export async function machineArtifacts(out,origin){
 // Scope published schema identifiers and references to this exact preview host.
 const schemas=JSON.parse(JSON.stringify(sourceSchemas),(key,value)=>
  (key==='$id'||key==='$ref')&&typeof value==='string'
   ?value.replace('https://compromisly.com/schemas/',origin+'/schemas/'):value);
 const bundle=JSON.parse(await readFile(`${fixtureRoot}/build-input.json`,'utf8'));
 const limitation=bundle.kDoubleAuction.receipt.limitations[0];
 const write=async(p,v)=>{await mkdir(path.dirname(out+p),{recursive:true});await writeFile(out+p,typeof v==='string'?v:JSON.stringify(v,null,2)+'\n');};
 const base=`/examples/${protocol}`,receiptBase=base+'/publishable-v2';
 const receipts=[];
 for(const name of (await readdir(`${fixtureRoot}/examples`)).filter(n=>/^receipt-.*\.json$/.test(n)).sort()){
  await mkdir(out+receiptBase,{recursive:true});await cp(`${fixtureRoot}/examples/${name}`,out+receiptBase+'/'+name);
  const r=JSON.parse(await readFile(`${fixtureRoot}/examples/${name}`,'utf8'));
  receipts.push({url:receiptBase+'/'+name,schema:'receipt',outcome:r.outcome,reasonCode:r.reasonCode,mechanism:r.mechanism});
 }
 await mkdir(out+'/keys',{recursive:true});await cp(`${fixtureRoot}/keys/preview-demo.json`,out+'/keys/preview-demo.json');
 for(const [name,s] of Object.entries(schemas))await write(`/schemas/${protocol}/${name}.schema.json`,s);
 const k=bundle.kDoubleAuction;
 const other=[];
 const example=async(name,schema,body)=>{const url=base+'/'+name+'.json';await write(url,body);other.push({url,schema});};
 await example('commit-a','commit',k.commitA);await example('commit-b','commit',k.commitB);
 for(const party of ['A','B']){await example('reveal-'+party.toLowerCase(),'reveal',JSON.parse(k[`commitPreimage${party}_jcs`]));await example('envelope-'+party.toLowerCase(),'envelope',k[`reveal${party}`].envelope);}
 const open={protocol,subject:k.receipt.subject,counterpart:{kind:'human_invite',principalId:'principal:synthetic-client'},deadline:k.receipt.deadline,mechanism:'k_double_auction',mechanismParams:{k:'0.5'}};
 await example('open-table','open-table',open);
 const grant={protocol,grantId:'01996c2e-7a11-7000-a000-000000000090',principalId:'principal:synthetic-freelancer',delegateId:'agent:synthetic-freelancer',scopes:['table:open','envelope:commit','envelope:reveal','table:close','receipt:read'],constraints:{mechanisms:['k_double_auction'],maxNotional:{currency:'USD',amount:'500.00'},counterpartAllowlist:['principal:synthetic-client']},notBefore:'2026-09-19T00:00:00.000Z',expiresAt:'2026-09-26T00:00:00.000Z'};
 await example('delegated-grant','grant',grant);
 const error={protocol,error:{reasonCode:'CMP_NOT_IMPLEMENTED_LIVE',message:'Documentation-only preview. No live settlement endpoint.'}};
 await example('not-live-error','error',error);
 await write(base+'/index.json',{protocol,capabilityTier:'demo',verificationMode:'demo_signed',description:'Synthetic fixtures, not records of real transactions. Envelope examples are public synthetic teaching data; never upload private envelopes to the viewer.',receipts,other});
 await write(base+'/wedge-walkthrough.json',{protocol,capabilityTier:'demo',verificationMode:'demo_static',subject:'Upwork-style hourly negotiation; no Upwork integration',invitation:{channel:'link',url:origin+'/#one-sided-table',recipient:'client@example.invalid',sent:false},consent:'Submitting a maximum would commit it to the named mechanism. The maximum is not published. Settlement is not payment. This preview sends and stores nothing.',steps:[{state:'awaiting_commits',operation:'open_table',example:base+'/open-table.json'},{state:'sealed',operation:'commit_envelope',buyer:base+'/commit-a.json',seller:base+'/commit-b.json'},{state:'awaiting_reveals',operation:'reveal_envelope',rule:'Only after both commitments; never reveal on invitation alone.'},{state:'settled',receipt:receiptBase+'/receipt-kda-settled.json'},{state:'no_deal',receipt:receiptBase+'/receipt-kda-no-overlap.json'}]});
 const ops=[['open_table','table:open','post','/tables','open-table'],['commit_envelope','envelope:commit','post','/tables/{tableId}/commit','commit'],['reveal_envelope','envelope:reveal','post','/tables/{tableId}/reveal','reveal'],['get_status','receipt:read','get','/tables/{tableId}',null],['close_table','table:close','post','/tables/{tableId}/close',null],['get_receipt','receipt:read','get','/receipts/{receiptId}',null],['verify_receipt','receipt:verify','post','/receipts/verify','receipt']];
 const mapping={open_table:open,commit_envelope:k.commitA,reveal_envelope:JSON.parse(k.commitPreimageA_jcs),verify_receipt:k.receipt};
 const paths={};
 for(const [id,scope,method,p,s] of ops){
  const params=[{name:'CMP-Protocol',in:'header',required:true,schema:{const:protocol}}];
  for(const idName of ['tableId','receiptId'])if(p.includes('{'+idName+'}'))params.push({name:idName,in:'path',required:true,schema:uuid});
  if(method==='post')params.push(...['Idempotency-Key','X-CMP-Request-Id'].map(name=>({name,in:'header',required:true,schema:uuid})));
  const operation={operationId:id,summary:id,description:`Specified, not live. Required delegated scope: ${scope}. No hosted engine or live issuer is offered. Static examples only.`,parameters:params,security:id==='verify_receipt'?[]:[{delegatedBearer:[]}],responses:{'501':{description:'Required response of any future preview stub (no stub is deployed here).',content:{'application/json':{schema:{$ref:schemas.error.$id},example:error}}},'409':{description:'State, replay or idempotency conflict (specified).',content:{'application/json':{schema:{$ref:schemas.error.$id}}}}},'x-capabilityTier':'demo','x-live':false,'x-required-scopes':[scope]};
  if(method==='post')operation.requestBody={required:true,content:{'application/json':{schema:s?{$ref:schemas[s].$id}:{type:'object',properties:{protocol:{const:protocol}},required:['protocol']},example:mapping[id]||{protocol}}}};
  paths['/v0.1'+p]={[method]:operation};
 }
 const api={openapi:'3.1.0',info:{title:'Compromisly — specified protocol / demo artifacts',version:'0.1.1-demo',description:`Documentation only; not live. No endpoint here negotiates, authenticates or takes payment. Receipts verify locally with a demo public key. ${limitation}`},servers:[{url:origin,description:'Static non-production preview, not a live API'}],paths,components:{securitySchemes:{delegatedBearer:{type:'http',scheme:'bearer',description:'Specified principal-bound scoped grant, no live issuer in this preview.'}}},'x-capabilityTier':'demo','x-live':false};
 await write('/openapi.json',api);await write('/openapi.yaml',YAML.stringify(api));
 const tools=ops.map(([name,scope,method,p,s])=>({name,description:`Specified, not live: ${name}. ${name==='verify_receipt'?'Use /verify/ for the implemented in-browser equivalent.':''}`,inputSchema:s?{$ref:schemas[s].$id}:{type:'object'},annotations:{readOnlyHint:method==='get'||name==='verify_receipt',destructiveHint:false,idempotentHint:true,openWorldHint:false},requiredScopes:[scope],capabilityTier:'demo',live:false}));
 tools.splice(4,0,{name:'cast_vote',description:'Specified alias; creates single_text envelope {vote: accept|reject}, then uses the same commit/reveal flow. Not a side channel. Not live.',inputSchema:{type:'object',properties:{tableId:uuid,vote:{enum:['accept','reject']}},required:['tableId','vote']},requiredScopes:['envelope:commit'],capabilityTier:'demo',live:false});
 await write('/mcp-tools.json',{protocol,capabilityTier:'demo',transport:null,description:'Documentation-only tool descriptor, not a running MCP server.',mutatingContext:{identity:'principalId + delegateId + grantId in delegated credential; credentials must be scoped to the acting party',headers:['CMP-Protocol','Idempotency-Key','X-CMP-Request-Id'],retry:'Same key + same canonical body reuses response; different body is CMP_IDEM_REUSE. Specified, not enforced here.'},tools});
 await write('/.well-known/agent-card.json',{name:'Compromisly',description:`Neutral settlement layer specification. cmp.protocol.v0.1. Auth is specified, not offered. Static demo artifacts and local receipt verification only. ${limitation}`,version:'0.1.1-demo',capabilityTier:'demo',documentationUrl:origin+'/developers/',capabilities:{streaming:false,pushNotifications:false},supportedInterfaces:[],defaultInputModes:['application/json'],defaultOutputModes:['application/json'],security:[],skills:[['open-table','Open table'],['commit-envelope','Commit envelope'],['reveal-envelope','Reveal envelope'],['verify-receipt','Verify receipt']].map(([id,name])=>({id,name,description:id==='verify-receipt'?'Local browser demo verification at /verify/; no live agent transport.':'Specified only. No live transport.',tags:['settlement',protocol]}))});
 await write('/errors/reason-codes.json',{protocol,capabilityTier:'demo',reasonCodes:bundle.reasonCodes});
 await write('/terms.json',{protocol,version:'0.1.1-demo',capabilityTier:'demo',verificationMode:'demo_signed',productionTrusted:false,settlementHooks:null,reputationEligible:false,limitations:[limitation],legal:'Not legal advice, not an escrow agent, not a law firm. Synthetic examples do not create a contract or payment.',service:'No live negotiation, mail, credentials, identity issuer, reputation, payments or escrow. Demo key verification does not prove identity or mechanism execution.',privacy:'Receipt verification is local; no receipt bodies, private reservations, or counterpart prose are sent to analytics. No analytics is enabled in this preview.',links:{human:origin+'/terms/',privacy:origin+'/privacy/'}});
 const entries=['/.well-known/agent-card.json','/openapi.json','/openapi.yaml','/terms.json','/mcp-tools.json','/errors/reason-codes.json','/keys/preview-demo.json','/developers/','/verify/',base+'/index.json',base+'/wedge-walkthrough.json',...Object.keys(schemas).map(n=>`/schemas/${protocol}/${n}.schema.json`),...receipts.map(r=>r.url),...other.map(r=>r.url)];
 await write('/llms.txt',`# Compromisly\n\nNeutral settlement layer specification: sealed constraints, explicit mechanism, signed receipt.\nProtocol: ${protocol}. capabilityTier: demo. verificationMode: demo_signed. Not live settlement.\n\n${limitation}\n\nFirst wedge: a freelancer agent and a human client on a constrained hourly-rate form. Synthetic walkthrough only; no live email or Upwork integration.\nAuth, MCP/A2A transports and commit/reveal engine are specified, not offered. Payments, escrow, reputation and production keys are not implemented. No-deal is not misconduct.\n\n${entries.map(p=>`- ${origin+p}`).join('\n')}\n`);
 return {limitation,receipts,other};
}
