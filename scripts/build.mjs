import {cp,mkdir,rm,writeFile,readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';
import {machineArtifacts} from '../src/machine-artifacts.mjs';
import {pages} from '../src/pages.mjs';
import './compile-validator.mjs';
const origin=process.env.PREVIEW_ORIGIN||'https://hoy-296-compromisly-a2a-preview.netlify.app';
const url=new URL(origin);
if(url.origin!==origin||(!url.hostname.endsWith('.netlify.app')&&!['127.0.0.1','localhost'].includes(url.hostname))||url.username||url.password)throw Error('PREVIEW_ORIGIN must be a clean non-production Netlify or localhost origin');
const out='dist';await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
const artifacts=await machineArtifacts(out,origin);
for(const [p,html] of Object.entries(pages(origin,artifacts))){await mkdir(path.dirname(out+'/'+p),{recursive:true});await writeFile(out+'/'+p,html);}
await mkdir(out+'/styles',{recursive:true});await cp('src/a2a.css',out+'/styles/a2a.css');
await mkdir(out+'/assets',{recursive:true});await cp('assets/a2a',out+'/assets/a2a',{recursive:true});await cp('assets/favicon.svg',out+'/assets/favicon.svg');
await mkdir(out+'/assets/fonts',{recursive:true});
for(const [family,weights] of [['sans',[400,600]],['mono',[400]]]){
 for(const weight of weights){const file=`ibm-plex-${family}-latin-${weight}-normal.woff2`;await cp(`node_modules/@fontsource/ibm-plex-${family}/files/${file}`,out+'/assets/fonts/'+file);}
 await cp(`node_modules/@fontsource/ibm-plex-${family}/LICENSE`,out+`/assets/fonts/LICENSE-ibm-plex-${family}.txt`);
}
await build({entryPoints:['src/viewer.mjs'],bundle:true,platform:'browser',format:'iife',target:['es2022'],minify:true,outfile:out+'/scripts/viewer.js',legalComments:'eof'});
await writeFile(out+'/robots.txt','User-agent: *\nDisallow: /\n');
await cp('src/headers',out+'/_headers');await cp('src/redirects',out+'/_redirects');
const files=[];async function walk(dir){for(const x of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,x.name);if(x.isDirectory())await walk(p);else files.push(p);}}await walk(out);
const bytes=await Promise.all(files.map(async p=>(await readFile(p)).length));
console.log(JSON.stringify({build:'non-production static draft; run test:all before handoff',origin,files:files.length,bytes:bytes.reduce((a,b)=>a+b,0)}));
