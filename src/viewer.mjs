import {verifyReceipt,MAX_BYTES} from './receipt-verifier.mjs';
const el=id=>document.getElementById(id);
const input=el('receipt-input');let epoch=0,verifiedText='';
const labels={CMP_SETTLED:'Settled',CMP_NO_OVERLAP:'No overlap in announced constraints',CMP_EXPIRED_COMMIT_WINDOW:'Commit window expired',CMP_EXPIRED_REVEAL_WINDOW:'Reveal window expired',CMP_WITHDRAWN:'Withdrawn before seal',CMP_TEXT_REJECTED:'Public proposal rejected',CMP_ABORTED_PROTOCOL:'Protocol aborted'};
const mechanisms={k_double_auction:'k-double-auction — weighted price within the announced constraints.',nash_bargaining:'Nash bargaining — maximum product of declared surpluses over matching assignments.',single_text:'Single-text mediation — committed accept/reject votes on a frozen public proposal.'};
function reset(){
 verifiedText='';el('receipt-detail').hidden=true;el('raw-section').hidden=true;el('raw-receipt').textContent='';el('checks').replaceChildren();el('limitations').replaceChildren();el('public-result').textContent='';el('public-metadata').textContent='';el('outcome').textContent='';el('mode').textContent='';el('copy-status').textContent='';delete el('result').dataset.state;
}
function result(report){
 reset();el('result').dataset.state=report.state;
 el('verdict').textContent=report.state==='valid-preview'?'Valid (demo) ✓':report.state==='unsupported-version'?'Unsupported version':'Invalid';
 el('message').textContent=report.message;
 el('mode').textContent=report.state==='valid-preview'?'Demo signed · local only':report.state==='unsupported-version'?'Unsupported':'No valid demo receipt';
 for(const check of report.checks||[]){const li=document.createElement('li');li.textContent=(check.pass?'PASS · ':'FAIL · ')+check.id;el('checks').append(li);}
 if(report.code==='CMP_PRIVATE_ENVELOPE'){input.value='';el('receipt-file').value='';}
 if(report.receipt){
  const r=report.receipt;el('receipt-detail').hidden=false;
  el('outcome').textContent=`${labels[r.reasonCode]||r.outcome} · ${r.reasonCode}`;
  el('public-result').textContent=r.result?((r.outcome!=='settled'?'No settlement. Public proposal/votes only:\n':'')+JSON.stringify(r.result,null,2)):'No public terms (no deal).';
  el('mechanism').textContent=mechanisms[r.mechanism];
  el('public-metadata').textContent=JSON.stringify({receiptId:r.receiptId,tableId:r.tableId,subject:r.subject,commitments:r.commitments,partyRoles:r.result?.kind==='unit_price'?{buyer:r.result.buyerPartyId,seller:r.result.sellerPartyId}:'Party A / Party B; roles not asserted on this receipt',openedAt:r.openedAt,deadline:r.deadline,issuedAt:r.issuedAt},null,2);
  for(const text of r.limitations){const p=document.createElement('p');p.textContent=text;el('limitations').append(p);}
  verifiedText=JSON.stringify(r,null,2);el('raw-receipt').textContent=verifiedText;el('raw-section').hidden=false;
 }
 el('verdict').focus();
}
async function verify(text=input.value){const ticket=++epoch;reset();el('verdict').textContent='Checking locally…';el('message').textContent='No upload is being made.';const report=await verifyReceipt(text);if(ticket===epoch)result(report);}
async function sample(name){
 const ticket=++epoch;reset();el('verdict').textContent='Loading synthetic example…';
 try{const file=name==='invalid'?'receipt-kda-settled.json':name;if(!/^receipt-[a-z-]+\.json$/.test(file))throw Error();const response=await fetch('/examples/cmp.protocol.v0.1/publishable-v2/'+file,{credentials:'omit',cache:'no-store'});if(!response.ok)throw Error();const text=await response.text();if(ticket!==epoch)return;const r=JSON.parse(text);if(name==='invalid')r.result.price='83.50';input.value=JSON.stringify(r,null,2);await verify();}catch{if(ticket===epoch)result({state:'invalid',message:'The synthetic example could not be loaded. Paste or upload a receipt instead.'});}
}
el('verify-button').addEventListener('click',()=>verify());
input.addEventListener('input',()=>{epoch++;reset();el('verdict').textContent='Ready to verify';el('message').textContent='Input changed. Verify again.';});
el('clear-button').addEventListener('click',()=>{epoch++;input.value='';el('receipt-file').value='';reset();el('verdict').textContent='Ready to verify';el('message').textContent='Cleared. No receipt loaded.';input.focus();});
for(const button of document.querySelectorAll('[data-sample]'))button.addEventListener('click',()=>sample(button.dataset.sample));
el('load-selected').addEventListener('click',()=>sample(el('example-select').value));
el('receipt-file').addEventListener('change',async()=>{
 const file=el('receipt-file').files[0];const ticket=++epoch;reset();if(!file)return;
 if(file.size>MAX_BYTES){result({state:'invalid',message:'Receipt exceeds the 256 KiB limit. File was not read.'});return;}
 if(!/\.json$/i.test(file.name)){result({state:'invalid',message:'Choose a .json receipt file.'});return;}
 try{const text=await file.text();if(ticket!==epoch)return;input.value=text;await verify();}catch{if(ticket===epoch)result({state:'invalid',message:'Could not read this file.'});}
});
el('copy-button').addEventListener('click',async()=>{if(!verifiedText)return;try{await navigator.clipboard.writeText(verifiedText);el('copy-status').textContent='Copied receipt.';}catch{el('copy-status').textContent='Clipboard unavailable. Select the read-only JSON to copy.';}});
