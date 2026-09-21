import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname} from 'node:path';
const root=resolve('dist');
const hostHeaders=Object.fromEntries((await readFile('dist/_headers','utf8')).split('\n').slice(1).filter((line,i,arr)=>line.startsWith('  ')&&arr.slice(0,i).every(x=>x.startsWith('  '))).map(line=>{const i=line.indexOf(':');return [line.slice(0,i).trim(),line.slice(i+1).trim()];}));
const server=createServer(async(req,res)=>{try{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=resolve(root,'.'+p);if(!file.startsWith(root+'/')&&file!==root)throw 0;let body;try{body=await readFile(file);}catch{file=resolve(file,'index.html');body=await readFile(file);}res.writeHead(200,{...hostHeaders,'Content-Type':({'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2','.webp':'image/webp','.txt':'text/plain','.yaml':'application/yaml'})[extname(file)]||'application/octet-stream'}).end(body);}catch{res.writeHead(404,{'Content-Type':'text/html'}).end(await readFile('dist/404.html').catch(()=>Buffer.from('not found')));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=process.env.BASE_URL||`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true});const report={routes:[],viewports:[],verdicts:[],axe:[],consoleErrors:[]};
try{
 await mkdir('artifacts/hoy-296',{recursive:true});
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:900}});const page=await context.newPage();page.on('pageerror',e=>report.consoleErrors.push(e.message));
  const external=[];page.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url());});
  for(const route of ['/','/verify/','/developers/','/privacy/','/terms/','/disclosure/','/corrections/']){
   const res=await page.goto(base+route);assert.equal(res.status(),200,route);
   assert.equal(await page.locator('h1').count(),1);
   assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${width} ${route} overflow`);
   if(['/', '/verify/'].includes(route)){const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();assert.deepEqual(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[],`${width} ${route} a11y`);report.axe.push({width,route,violations:axe.violations.length});}
  }
  await page.goto(base+'/');assert.match(await page.locator('h1').innerText(),/Sealed constraints\. Explicit mechanism\. Signed receipt\./);
  if(width===1440){await page.evaluate(()=>document.fonts.ready);const geometry=await page.evaluate(()=>Object.fromEntries(['.site-header','.hero','h1','.hero-detail','.machine-strip'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [s,{top:r.top,bottom:r.bottom,height:r.height}];})));console.log(JSON.stringify({geometry}));assert.ok(geometry['.machine-strip'].bottom<=900,'machine strip visible above desktop fold');}
  await page.screenshot({path:`artifacts/hoy-296/home-${width}.png`,fullPage:true});
  await page.goto(base+'/verify/');
  await page.getByRole('button',{name:'Load settled example',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#verdict').textContent.includes('Valid (demo)'));
  assert.match(await page.locator('#public-result').innerText(),/82\.50/);
  assert.equal(await page.locator('#verdict').evaluate(e=>e===document.activeElement),true);
  await page.getByRole('button',{name:'Load no-deal example',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#outcome').textContent.includes('CMP_NO_OVERLAP'));
  const examples=JSON.parse(await readFile('dist/examples/cmp.protocol.v0.1/index.json','utf8')).receipts;
  for(const row of examples){const fixture=JSON.parse(await readFile('dist'+row.url,'utf8'));await page.locator('#example-select').selectOption(row.url.split('/').pop());await page.locator('#load-selected').click();await page.waitForFunction(id=>document.querySelector('#raw-receipt').textContent.includes(id),fixture.receiptId);assert.match(await page.locator('#verdict').innerText(),/Valid \(demo\)/);}
  await page.getByRole('button',{name:'Load invalid example',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#verdict').textContent==='Invalid');
  const receipt=JSON.parse(await readFile('dist/examples/cmp.protocol.v0.1/publishable-v2/receipt-kda-settled.json','utf8'));
  receipt.protocol='cmp.protocol.v9.9';await page.locator('#receipt-input').fill(JSON.stringify(receipt));await page.getByRole('button',{name:'Verify locally',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#verdict').textContent==='Unsupported version');
  const network=[];page.on('request',r=>network.push(r.url()));
  await page.locator('#receipt-file').setInputFiles('dist/examples/cmp.protocol.v0.1/publishable-v2/receipt-kda-settled.json');await page.waitForFunction(()=>document.querySelector('#verdict').textContent.includes('Valid (demo)'));
  assert.deepEqual(network,[],'file verification stays local');
  await page.screenshot({path:`artifacts/hoy-296/viewer-${width}.png`,fullPage:true});
  await page.locator('#receipt-input').fill(JSON.stringify({envelope:{reservation:{amount:'private-secret-123'}}}));await page.getByRole('button',{name:'Verify locally',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Envelopes are private'));
  assert.equal(await page.locator('#receipt-input').inputValue(),'');assert.ok(!(await page.locator('#result').innerText()).includes('private-secret'));
  await page.locator('#receipt-file').setInputFiles({name:'oversize.json',mimeType:'application/json',buffer:Buffer.alloc(300*1024,32)});await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('256 KiB'));
  assert.deepEqual(external,[],'no third-party requests');
  report.viewports.push(width);await page.close();
 }
 const page=await browser.newPage();for(const r of ['/checklist/','/workshop/','/unknown/nested/'])assert.equal((await page.goto(base+r)).status(),404);
 await page.goto(base+'/verify/');await page.keyboard.press('Tab');assert.equal(await page.locator(':focus').getAttribute('href'),'#main');
 await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>document.documentElement.style.fontSize='200%');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'200% text zoom');
 assert.deepEqual(report.consoleErrors,[]);report.verdicts=['valid-preview','invalid','unsupported-version','private-envelope-refused','oversized-file-refused'];report.routes=['/','/verify/','/developers/','/privacy/','/terms/','/disclosure/','/corrections/'];
 report.fixtureChecksPerViewport=8;report.testEnvironment=process.env.BASE_URL?'hosted Chromium against '+base:'local Chromium with configured CSP; not Netlify host proof';
 await writeFile('artifacts/hoy-296/browser-report.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{await browser.close();await new Promise(r=>server.close(r));}
