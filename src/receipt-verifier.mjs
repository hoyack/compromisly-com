import validateSchema from '../.generated/receipt-validator.cjs';
export const PROTOCOL='cmp.protocol.v0.1';
export const MAX_BYTES=256*1024;
export const DEMO_KEY={keyId:'cmp-preview-demo-ed25519-3',kty:'OKP',crv:'Ed25519',x:'BMXfBL2NBmrfDwx3sZJs397S5LCfPSIfAt52MINxBLY'};
export function canonicalize(value){
 if(value===null||typeof value!=='object')return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(canonicalize).join(',')+']';
 return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonicalize(value[k])).join(',')+'}';
}
function decode(s){return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));}
// Bound work before parsing, reject duplicate keys and non-integer wire tokens.
export function parseStrict(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BYTES)throw new Error('CMP_PAYLOAD_TOO_LARGE');
 const tokens=text.match(/"(?:[^"\\\x00-\x1f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|true|false|null|[{}\[\]:,]|[^\s]/g)||[];
 let i=0,nodes=0;
 const bad=()=>{throw new Error('CMP_ENVELOPE_SCHEMA');};
 function value(depth=0){
  if(depth>32||++nodes>12000)bad();
  const t=tokens[i++];
  if(t==='{'){
   const seen=new Set();if(tokens[i]==='}'){i++;return;}
   while(i<tokens.length){let key;try{key=JSON.parse(tokens[i++]);}catch{bad();}if(typeof key!=='string'||!key.isWellFormed()||seen.has(key)||tokens[i++]!==':')bad();seen.add(key);value(depth+1);const next=tokens[i++];if(next==='}')return;if(next!==',')bad();}bad();
  }else if(t==='['){if(tokens[i]===']'){i++;return;}while(i<tokens.length){value(depth+1);const next=tokens[i++];if(next===']')return;if(next!==',')bad();}bad();}
  else if(t?.startsWith('"')){const s=JSON.parse(t);if(!s.isWellFormed())bad();}
  else if(!['true','false','null'].includes(t)&&(!/^-?(?:0|[1-9][0-9]*)$/.test(t)||!Number.isSafeInteger(Number(t))))bad();
 }
 value();if(i!==tokens.length)bad();return JSON.parse(text);
}
const privateNames=new Set(['envelope','payload','reservation','reservations','declaredUtility','disagreementUtility','blindingNonce','privateKey','seed','bid','ask','bidMinor','askMinor','utilities']);
const privateJwkNames=new Set(['d','p','q','dp','dq','qi','oth','k']);
function inspect(value){
 if(typeof value==='string'&&(/\0|<\/?[a-z][^>]*>/i.test(value)||/text\/(?:html|xml)|application\/xml/i.test(value)))throw new Error('CMP_UNTRUSTED_TEXT_REJECTED');
 if(value&&typeof value==='object'){
  if(typeof value.kty==='string'&&Object.keys(value).some(k=>privateJwkNames.has(k)))throw new Error('CMP_PRIVATE_ENVELOPE');
  for(const [k,v] of Object.entries(value)){if(privateNames.has(k))throw new Error('CMP_PRIVATE_ENVELOPE');inspect(v);}
 }
}
const messages={CMP_UNSUPPORTED_VERSION:'Unsupported version. Use cmp.protocol.v0.1 receipts.',CMP_PAYLOAD_TOO_LARGE:'Receipt exceeds the 256 KiB limit.',CMP_PRIVATE_ENVELOPE:'Envelopes are private; paste a receipt. Private fields are not displayed.',CMP_UNTRUSTED_TEXT_REJECTED:'HTML, XML or NUL text is not accepted.',CMP_ENVELOPE_SCHEMA:'Receipt schema or canonical JSON profile failed.',CMP_KEY_UNKNOWN:'Key does not match the pinned preview demo key.',CMP_SIG_INVALID:'Demo signature failed. The receipt may have been changed.',CMP_CRYPTO_UNAVAILABLE:'Ed25519 is unavailable in this browser. Use a current browser on HTTPS.'};
export async function verifyReceipt(text){
 const checks=[];let code='CMP_ENVELOPE_SCHEMA';
 const fail=(reason)=>({state:reason==='CMP_UNSUPPORTED_VERSION'?'unsupported-version':'invalid',code:reason,message:messages[reason]||messages.CMP_ENVELOPE_SCHEMA,checks:[...checks,{id:reason,pass:false}],receipt:null});
 try{
  const receipt=parseStrict(text);inspect(receipt);
  if(!receipt||typeof receipt!=='object'||Array.isArray(receipt))return fail(code);
  if(typeof receipt.protocol==='string'&&receipt.protocol!==PROTOCOL)return fail('CMP_UNSUPPORTED_VERSION');
  if(!validateSchema(receipt))return fail(code);
  checks.push({id:'schema + version + bounded JSON',pass:true});
  const {verification,...body}=receipt;
  if(verification.keyId!==DEMO_KEY.keyId||verification.publicKey.x!==DEMO_KEY.x||(verification.publicKeyHex!==undefined&&verification.publicKeyHex!=='04c5df04bd8d066adf0f0c77b1926cdfded2e4b09f3d221f02de7630837104b6'))return fail('CMP_KEY_UNKNOWN');
  checks.push({id:'pinned demo key (not receipt-supplied trust)',pass:true});
  if(receipt.openedAt>receipt.deadline||receipt.issuedAt<receipt.openedAt)return fail(code);
  if(receipt.result?.kind==='unit_price'&&(receipt.result.buyerPartyId===receipt.result.sellerPartyId||!new RegExp('^[0-9]+'+(receipt.result.scale?'\\.[0-9]{'+receipt.result.scale+'}':'')+'$').test(receipt.result.price)))return fail(code);
  if(receipt.result?.kind==='text'){
   const votes=Object.values(receipt.result.votes);
   if(receipt.result.proposalHash!==receipt.mechanismParams.proposalHash||(receipt.outcome==='settled'&&!votes.every(v=>v==='accept'))||(receipt.reasonCode==='CMP_TEXT_REJECTED'&&!votes.includes('reject')))return fail(code);
   const proposal=canonicalize({protocol:PROTOCOL,tableId:receipt.tableId,proposalText:receipt.result.proposalText});
   const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(proposal));
   if('sha256:'+Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,'0')).join('')!==receipt.result.proposalHash)return fail('CMP_SIG_INVALID');
   checks.push({id:'public proposal hash',pass:true});
  }
  code='CMP_CRYPTO_UNAVAILABLE';
  const key=await crypto.subtle.importKey('jwk',{kty:DEMO_KEY.kty,crv:DEMO_KEY.crv,x:DEMO_KEY.x},{name:'Ed25519'},false,['verify']);
  code='CMP_SIG_INVALID';
  const ok=await crypto.subtle.verify('Ed25519',key,decode(verification.signature.slice(8)),new TextEncoder().encode(canonicalize(body)));
  if(!ok)return fail(code);
  checks.push({id:'Ed25519 over canonical receipt body',pass:true},{id:'demo only / no private envelope fields',pass:true});
  return {state:'valid-preview',code:'CMP_PREVIEW_ONLY',message:'Preview demo signature. Not production-trusted.',checks,receipt};
 }catch(error){return fail(messages[error.message]?error.message:code);}
}
