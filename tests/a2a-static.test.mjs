import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,existsSync} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?walk(path.join(dir,f.name)):[path.join(dir,f.name)]);
assert.match(readFileSync('dist/index.html','utf8'),/property="og:image" content="[^"]+\.jpg"/,'crawler-compatible JPEG social card');
const files=walk('dist');const html=files.filter(f=>f.endsWith('.html'));assert.equal(html.length,8);
for(const f of html){const s=readFileSync(f,'utf8');assert.match(s,/noindex,nofollow/);assert.doesNotMatch(s,/https:\/\/compromisly\.com|formsubmit|calendly|plausible|Book a workshop|Get the free prep checklist/i);assert.equal((s.match(/<h1[ >]/g)||[]).length,1);assert.doesNotMatch(s,/<form|<script[^>]*>[^<]+/);for(const [,url] of s.matchAll(/(?:href|src)="([^"]+)"/g)){if(!url.startsWith('/')||url.startsWith('//'))continue;const target='dist'+url.split('#')[0];assert.ok(existsSync(target),`${f}: ${url}`);}}
for(const p of ['checklist','workshop','toolkit','guides','docs','tests','src','node_modules','.env'])assert.equal(existsSync('dist/'+p),false,p+' excluded');
assert.match(readFileSync('dist/robots.txt','utf8'),/Disallow: \//);
const headers=readFileSync('dist/_headers','utf8');assert.match(headers,/X-Robots-Tag: noindex, nofollow/);assert.doesNotMatch(headers,/unsafe-inline|unsafe-eval|plausible/);assert.match(headers,/form-action 'none'/);
assert.match(readFileSync('dist/_redirects','utf8'),/\/\* \/404.html 404/);
assert.equal(readFileSync('netlify.toml','utf8').includes('https://plausible.io'),false,'retired tracking host removed from hosting config');
const manifest=JSON.parse(readFileSync('docs/HOY-296-APPROVED-ASSETS.json'));
assert.equal(manifest.derivatives.length,9);for(const r of manifest.derivatives){const bytes=readFileSync('dist/'+r.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256);assert.equal(bytes.length,r.bytes);}
const total=files.reduce((n,f)=>n+statSync(f).size,0);assert.ok(total<1500000,'entire uncompressed draft under above-fold budget');
console.log(JSON.stringify({staticPages:html.length,files:files.length,uncompressedBytes:total,approvedDerivativeHashes:9,localLinks:'pass',hostPolicies:'configured, not yet Netlify-verified'}));
