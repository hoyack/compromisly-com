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
assert.ok(pages.length >= 12, 'expected complete route set including custom 404');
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
  assert.match(html, /<script defer data-domain="compromisly\.com" src="https:\/\/plausible\.io\/js\/script\.js"><\/script>/, `${rel}: Plausible analytics`);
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
assert.match(checklist, /action="https:\/\/formsubmit\.co\/hello@hoyack\.com"/);
assert.doesNotMatch(checklist, /data-netlify|netlify-honeypot|name="form-name"/, 'FormSubmit path must not retain Netlify-only attributes');
assert.match(checklist, /name="source" value="compromisly"/);
assert.match(checklist, /name="offer" value="free-negotiation-prep-checklist"/);
assert.match(checklist, /name="_subject" value="Compromisly checklist request"/);
assert.match(checklist, /name="_next" value="https:\/\/compromisly\.com\/checklist\/thanks\/\?submitted=1"/);
assert.match(checklist, /name="_honey"/);
assert.match(checklist, /name="bot-field"/);
assert.match(checklist, /name="privacy-consent"/);

const thanks = await readFile(path.join(root, 'checklist/thanks/index.html'), 'utf8');
assert.match(thanks, /data-conversion-view="checklist_requested" data-conversion-param="submitted"/, 'thank-you view must declare a guarded authoritative conversion');
const clientScript = await readFile(path.join(root, 'scripts/main.js'), 'utf8');
assert.match(clientScript, /window\.plausible=window\.plausible\|\|function/, 'analytics queue must exist before custom events');
assert.match(clientScript, /new URLSearchParams\(location\.search\)/, 'view conversions must require the form-success query marker');

const privacy = await readFile(path.join(root, 'privacy/index.html'), 'utf8');
assert.match(privacy, /FormSubmit/, 'privacy notice must name the form processor');
assert.match(privacy, /Plausible/, 'privacy notice must name the analytics provider');

const notFound = await readFile(path.join(root, '404.html'), 'utf8');
assert.match(notFound, /<meta name="robots" content="noindex,follow">/, '404 must be noindexed');
assert.match(notFound, /<h1>That route did not make the agenda<\/h1>/, '404 must explain the missing route');

for (const required of ['README.md', '.env.example', 'netlify.toml', 'robots.txt', 'sitemap.xml', 'scripts/build.mjs', 'docs/CONCEPT.md', 'docs/CRO.md', 'docs/REVENUE.md', 'docs/CONTENT-LOOP.md', 'docs/DEPLOYMENT.md', 'docs/ANALYTICS.md', 'docs/ASSET-PROVENANCE.md']) await stat(path.join(root, required));
const cro = await readFile(path.join(root, 'docs/CRO.md'), 'utf8');
assert.match(cro, /Growth\/Revenue Operations/, 'CRO brief must name the lead-response owner');
assert.match(cro, /one business day/, 'CRO brief must define the first-touch SLA');
assert.match(cro, /`checklist_submit`.*`checklist_requested`/s, 'CRO brief must map intent to the authoritative conversion');
const analytics = await readFile(path.join(root, 'docs/ANALYTICS.md'), 'utf8');
assert.match(analytics, /Plausible is active/, 'analytics runbook must reflect production instrumentation');
assert.match(analytics, /FormSubmit/, 'analytics runbook must reflect the production form path');
const architecture = await readFile(path.join(root, 'docs/ARCHITECTURE.md'), 'utf8');
assert.doesNotMatch(architecture, /Netlify Forms/, 'architecture must not claim the retired form path');
const deployment = await readFile(path.join(root, 'docs/DEPLOYMENT.md'), 'utf8');
assert.match(deployment, /try_files \$uri \$uri\/ =404/, 'K3s runbook must reject unknown routes');
assert.match(deployment, /error_page 404 \/404\.html/, 'K3s runbook must serve the custom 404');
const readme = await readFile(path.join(root, 'README.md'), 'utf8');
assert.doesNotMatch(readme, /uses Netlify Forms/, 'README must not claim the retired form path');

const netlify = await readFile(path.join(root, 'netlify.toml'), 'utf8');
assert.match(netlify, /publish = "dist"/, 'Netlify must publish isolated dist');
assert.match(netlify, /form-action 'self' https:\/\/formsubmit\.co/, 'CSP must permit the production form endpoint');
assert.match(netlify, /from = "\/\*"\s+to = "\/404\.html"\s+status = 404/, 'Netlify catch-all must return a real 404');
const buildScript = await readFile(path.join(root, 'scripts/build.mjs'), 'utf8');
assert.match(buildScript, /\['404\.html', '404\.html'\]/, 'deploy artifact must include the custom 404');
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
assert.equal(pkg.scripts.build, 'node scripts/build.mjs', 'production build command');
assert.match(pkg.scripts['test:all'], /npm run build/, 'full suite must build the publish artifact');
assert.match(pkg.scripts['test:all'], /SITE_DIR=dist npm test/, 'full suite must browser-test dist without an external server');
const workflow = await readFile(path.join(root, '.github/workflows/validate.yml'), 'utf8');
assert.match(workflow, /run: npm run test:all/, 'CI must execute the complete browser suite');
console.log(`Static validation passed for ${pages.length} pages, locked copy, form, legal boundary, links, deploy isolation, and handoff docs.`);
