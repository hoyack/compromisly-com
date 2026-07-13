import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
const routes = ['/', '/toolkit/', '/guides/', '/about/', '/checklist/', '/checklist/thanks/', '/workshop/', '/privacy/', '/terms/', '/disclosure/', '/corrections/'];
await mkdir('artifacts', { recursive: true });
const browser = await chromium.launch({ headless: true });
for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  for (const route of routes) {
    const res = await page.goto(base + route, { waitUntil: 'networkidle' });
    assert.equal(res.status(), 200, `${route} 200`);
    assert.equal(await page.locator('h1').count(), 1, `${route} one h1`);
    assert.ok(await page.locator('footer').getByText('Not legal advice. Compromisly is not a law firm.').count(), `${route} legal boundary`);
  }
  assert.deepEqual(errors, [], `console errors ${viewport.width}: ${errors.join('; ')}`);
  await page.goto(base + '/', { waitUntil: 'networkidle' });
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
await browser.close();
console.log(`Verified ${routes.length} routes at desktop/mobile, menu, form controls, overflow, and zero console errors.`);
