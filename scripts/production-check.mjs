import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const baseURL = process.env.TEST_URL || 'http://127.0.0.1:3001';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));

try {
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]');
    if (!(link instanceof HTMLLinkElement)) throw new Error('Manifest link missing');
    return await (await fetch(link.href)).json();
  });
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.name, 'Kinetiq — Physics, made clear');
  assert.ok(manifest.icons.length >= 2);

  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  if (!await page.evaluate(() => Boolean(navigator.serviceWorker.controller))) {
    await page.reload({ waitUntil: 'networkidle' });
  }
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  console.log('PWA manifest and service worker: ready');

  await page.locator('input[aria-label="Choose a physics question image"]').setInputFiles('scripts/fixtures/physics-question.png');
  await page.waitForFunction(() => {
    const field = document.querySelector('#question-transcription');
    return field instanceof HTMLTextAreaElement && field.value.trim().length > 20;
  }, null, { timeout: 120000 });
  await page.locator('.solve-button').click();
  await page.locator('.answer-card').waitFor({ timeout: 20000 });
  assert.match(await page.locator('.answer-card').innerText(), /10 m\/s/);
  await page.waitForFunction(async () => (await caches.keys()).includes('kinetiq-ocr-engine'), null, { timeout: 15000 });
  const onlineCaches = await page.evaluate(async () => {
    const names = await caches.keys();
    const entries = {};
    for (const name of names) entries[name] = (await (await caches.open(name)).keys()).length;
    return entries;
  });
  console.log('Online cache entries:', onlineCaches);

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.getByRole('heading', { name: /Don’t just get the answer/ }).waitFor({ timeout: 15000 });
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  console.log('Offline app-shell reload: passed');

  await page.locator('input[aria-label="Choose a physics question image"]').setInputFiles('scripts/fixtures/physics-question.png');
  await page.waitForFunction(() => {
    const field = document.querySelector('#question-transcription');
    return field instanceof HTMLTextAreaElement && field.value.trim().length > 20;
  }, null, { timeout: 120000 });
  await page.locator('.solve-button').click();
  await page.locator('.answer-card').waitFor({ timeout: 20000 });
  assert.match(await page.locator('.answer-card').innerText(), /10 m\/s/);
  console.log('Offline OCR + local reasoning: passed ·', (await page.locator('.answer-card').innerText()).replace('\n', ' '));
  assert.deepEqual(pageErrors, []);
  console.log('All production/PWA checks passed.');
} finally {
  await context.setOffline(false).catch(() => {});
  await browser.close();
}
