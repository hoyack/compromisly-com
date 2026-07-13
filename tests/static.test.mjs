import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const ignored = new Set(['.git', 'node_modules', 'dist', 'artifacts', 'playwright-report', 'test-results']);
async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (ignored.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(full));
    else if (e.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const pages = await walk(root);
assert.ok(pages.length >= 11, 'expected complete route set');
const broken = [];
for (const file of pages) {
  const html = await readFile(file, 'utf8');
  const rel = path.relative(root, file);
  assert.match(html, /<title>[^<]+<\/title>/, `${rel}: title`);
  assert.match(html, /<meta name="description" content="[^"]+">/, `${rel}: description`);
  assert.match(html, /<link rel="canonical" href="https:\/\/compromisly\.com\//, `${rel}: canonical`);
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, `${rel}: one h1`);
  assert.match(html, /© <span data-year>2026<\/span> Hoyack\. All rights reserved\./, `${rel}: Hoyack footer`);
  assert.match(html, /Not legal advice\. Compromisly is not a law firm\./, `${rel}: legal boundary`);
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = m[1].split('#')[0].split('?')[0];
    if (!url || /^(https?:|mailto:|tel:|data:)/.test(url)) continue;
    const target = url.startsWith('/') ? path.join(root, url) : path.resolve(path.dirname(file), url);
    let candidate = target;
    try {
      if ((await stat(target)).isDirectory()) candidate = path.join(target, 'index.html');
      await stat(candidate);
    } catch { broken.push(`${rel}: ${m[1]}`); }
  }
}
assert.deepEqual(broken, [], `broken links:\n${broken.join('\n')}`);

const home = await readFile(path.join(root, 'index.html'), 'utf8');
assert.match(home, /<title>Compromisly \| Negotiation Prep for Operators<\/title>/);
assert.match(home, /<h1>Prepare the conversation before you walk into it<\/h1>/);
assert.match(home, /Get the free prep checklist/);
assert.match(home, /utm_source=compromisly/);
assert.ok((home.match(/class="script-card"/g) || []).length >= 3, 'expected three practical scripts');

const checklist = await readFile(path.join(root, 'checklist/index.html'), 'utf8');
assert.match(checklist, /name="compromisly-checklist"/);
assert.match(checklist, /method="POST"/);
assert.match(checklist, /data-netlify="true"/);
assert.match(checklist, /netlify-honeypot="bot-field"/);
assert.match(checklist, /name="form-name" value="compromisly-checklist"/);
assert.match(checklist, /name="source" value="compromisly"/);
assert.match(checklist, /name="offer" value="free-negotiation-prep-checklist"/);
assert.match(checklist, /action="\/checklist\/thanks\/"/);
assert.match(checklist, /name="privacy-consent"/);

for (const required of ['README.md', '.env.example', 'netlify.toml', 'robots.txt', 'sitemap.xml', 'scripts/build.mjs', 'docs/CONCEPT.md', 'docs/CRO.md', 'docs/CONTENT-LOOP.md', 'docs/DEPLOYMENT.md', 'docs/ANALYTICS.md', 'docs/ASSET-PROVENANCE.md']) await stat(path.join(root, required));
const netlify = await readFile(path.join(root, 'netlify.toml'), 'utf8');
assert.match(netlify, /publish = "dist"/, 'Netlify must publish isolated dist');
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
assert.equal(pkg.scripts.build, 'node scripts/build.mjs', 'production build command');
assert.match(pkg.scripts['test:all'], /npm run build/, 'full suite must build the publish artifact');
assert.match(pkg.scripts['test:all'], /SITE_DIR=dist npm test/, 'full suite must browser-test dist without an external server');
const workflow = await readFile(path.join(root, '.github/workflows/validate.yml'), 'utf8');
assert.match(workflow, /run: npm run test:all/, 'CI must execute the complete browser suite');
console.log(`Static validation passed for ${pages.length} pages, locked copy, form, legal boundary, links, deploy isolation, and handoff docs.`);
