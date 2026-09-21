import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const routes = [
  ['/', 'Prepare the conversation before you walk into it'],
  ['/toolkit/', 'Use the sentence that moves the decision'],
  ['/guides/', 'Prepare for the kind of conversation you are having'],
  ['/about/', 'Better conversations begin before the meeting'],
  ['/checklist/', 'Bring one clear page into the room'],
  ['/checklist/thanks/', 'Your preparation has started'],
  ['/workshop/', 'Workshop the conversation before it gets expensive'],
  ['/privacy/', 'Privacy notice'],
  ['/terms/', 'Terms of use'],
  ['/disclosure/', 'Commercial disclosure'],
  ['/corrections/', 'Corrections policy'],
];
const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
]);

async function startLocalServer() {
  const siteRoot = resolve(process.env.SITE_DIR || '.');
  const rootPrefix = siteRoot.endsWith(sep) ? siteRoot : `${siteRoot}${sep}`;
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
      let target = resolve(siteRoot, pathname.replace(/^\/+/, ''));
      if (target !== siteRoot && !target.startsWith(rootPrefix)) {
        response.writeHead(403).end('Forbidden');
        return;
      }
      if ((await stat(target)).isDirectory()) target = resolve(target, 'index.html');
      const body = await readFile(target);
      response.writeHead(200, { 'content-type': contentTypes.get(extname(target)) || 'application/octet-stream' });
      response.end(body);
    } catch {
      const body = await readFile(resolve(siteRoot, '404.html'));
      response.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      response.end(body);
    }
  });
  await new Promise((accept, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', accept);
  });
  const address = server.address();
  return { server, base: `http://127.0.0.1:${address.port}` };
}

let localServer;
let base = process.env.BASE_URL;
if (!base) {
  const local = await startLocalServer();
  localServer = local.server;
  base = local.base;
}

await mkdir('artifacts', { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(e.message));
    for (const [route, expectedH1] of routes) {
      const res = await page.goto(base + route, { waitUntil: 'networkidle' });
      assert.equal(res.status(), 200, `${route} 200`);
      assert.equal(await page.locator('h1').count(), 1, `${route} one h1`);
      assert.equal((await page.locator('h1').innerText()).trim(), expectedH1, `${route} route-specific h1`);
      assert.ok(await page.locator('footer').getByText('Not legal advice. Compromisly is not a law firm.').count(), `${route} legal boundary`);
    }
    assert.deepEqual(errors, [], `console errors ${viewport.width}: ${errors.join('; ')}`);
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('link[rel="stylesheet"]').getAttribute('href'), '/styles/main.css', `homepage stylesheet ${viewport.width}`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `no overflow ${viewport.width}`);
    await page.screenshot({ path: `artifacts/home-${viewport.width}.png`, fullPage: true });
    if (viewport.width < 500) {
      await page.locator('[data-nav-toggle]').click();
      assert.equal(await page.locator('[data-nav-toggle]').getAttribute('aria-expanded'), 'true');
    }
    await page.close();
  }
  const form = await browser.newPage();
  await form.goto(base + '/checklist/');
  for (const id of ['name', 'email', 'role', 'privacy-consent']) assert.ok(await form.locator(`#${id}`).count(), `missing ${id}`);
  assert.equal(await form.locator('input[name="source"]').getAttribute('value'), 'compromisly');
  assert.equal(await form.locator('input[name="offer"]').getAttribute('value'), 'free-negotiation-prep-checklist');
  await form.close();

  const analytics = await browser.newPage();
  const sameOriginFailedResources = [];
  analytics.on('requestfailed', request => {
    if (new URL(request.url()).origin === new URL(base).origin) sameOriginFailedResources.push(request.url());
  });
  await analytics.addInitScript(() => { window.__plausibleEvents = []; });
  await analytics.route('https://plausible.io/js/script.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.plausible=(event)=>window.__plausibleEvents.push(event);',
  }));
  await analytics.goto(base + '/checklist/thanks/', { waitUntil: 'networkidle' });
  assert.equal(await analytics.evaluate(() => window.__plausibleEvents.includes('checklist_requested')), false, 'direct thank-you view is not a conversion');
  await analytics.goto(base + '/checklist/thanks/?submitted=1', { waitUntil: 'networkidle' });
  assert.equal(await analytics.evaluate(() => window.__plausibleEvents.filter(event => event === 'checklist_requested').length), 1, 'form-success marker emits one authoritative conversion');
  assert.equal(new URL(analytics.url()).search, '', 'form-success marker is removed after tracking to prevent refresh duplicates');

  const notFoundResponse = await analytics.goto(base + '/missing/nested/', { waitUntil: 'networkidle' });
  assert.equal(notFoundResponse.status(), 404, 'deep unknown routes return 404');
  assert.equal(await analytics.locator('h1').count(), 1, 'custom deep 404 has one h1');
  assert.equal(await analytics.locator('h1').innerText(), 'That route did not make the agenda', 'custom 404 explains the missing route');
  assert.equal(await analytics.locator('meta[name="robots"]').getAttribute('content'), 'noindex,follow', 'custom 404 is noindexed');
  assert.equal(await analytics.locator('link[rel="stylesheet"]').getAttribute('href'), '/styles/main.css', 'custom 404 uses root-absolute stylesheet');
  assert.equal(await analytics.locator('script[src="/scripts/main.js"]').count(), 1, 'custom 404 uses root-absolute script');
  assert.deepEqual(sameOriginFailedResources, [], 'deep custom 404 has no failed same-origin resources');
  await analytics.close();
} finally {
  await browser.close();
  if (localServer) await new Promise((accept, reject) => localServer.close(error => error ? reject(error) : accept()));
}
console.log(`Verified ${routes.length} public routes at desktop/mobile, guarded conversion, custom 404, menu, form controls, overflow, and zero console errors.`);
