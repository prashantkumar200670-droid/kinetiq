import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const baseURL = process.env.TEST_URL || 'http://127.0.0.1:3000';
await mkdir('artifacts', { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const errors = [];
const failedRequests = [];

function monitor(page, name) {
  page.on('pageerror', (error) => errors.push(`${name} pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${name} console: ${message.text()}`);
  });
  page.on('requestfailed', (request) => failedRequests.push(`${name}: ${request.url()} · ${request.failure()?.errorText}`));
  page.on('response', (response) => {
    if (response.status() >= 400) failedRequests.push(`${name}: HTTP ${response.status()} ${response.url()}`);
  });
}

async function noHorizontalOverflow(page, label) {
  const dimensions = await page.evaluate(() => ({ width: window.innerWidth, scrollWidth: document.documentElement.scrollWidth }));
  assert.ok(dimensions.scrollWidth <= dimensions.width + 1, `${label} has horizontal overflow: ${JSON.stringify(dimensions)}`);
}

try {
  const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const page = await desktopContext.newPage();
  monitor(page, 'desktop');
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: /Don’t just get the answer/ }).waitFor();
  await noHorizontalOverflow(page, 'desktop initial');
  await page.screenshot({ path: 'artifacts/desktop-initial.png', fullPage: true });

  await page.locator('.sample-card').filter({ hasText: 'Accelerating from rest' }).click();
  await page.locator('.solve-button').click();
  await page.locator('.answer-card').waitFor({ timeout: 15000 });
  assert.match(await page.locator('.answer-card').innerText(), /10 m\/s/);
  assert.ok(await page.locator('.solution-step').count() >= 3);
  assert.match(await page.locator('.why-card').innerText(), /Acceleration/);
  await page.screenshot({ path: 'artifacts/desktop-solution.png', fullPage: true });

  await page.locator('.solution-footer').getByRole('button', { name: /Save for later/ }).click();
  await page.locator('.mode-card').filter({ hasText: 'Hint only' }).click();
  await page.locator('.hint-result').waitFor({ timeout: 15000 });
  await page.waitForFunction(() => document.querySelectorAll('.hint-item').length === 1);
  assert.equal(await page.locator('.answer-card').count(), 0);
  assert.equal(await page.locator('.solution-step').count(), 0);
  assert.doesNotMatch(await page.locator('.hint-result').innerText(), /10 m\/s/);
  await page.getByRole('button', { name: /Reveal next hint/ }).click();
  await page.getByRole('button', { name: /Reveal next hint/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.hint-item').length === 3);
  assert.doesNotMatch(await page.locator('.hint-result').innerText(), /10 m\/s/);
  await page.screenshot({ path: 'artifacts/desktop-hints.png', fullPage: true });

  await page.locator('.sidebar-nav').getByRole('button', { name: /Saved/ }).click();
  await page.locator('.library-view').waitFor();
  assert.equal(await page.locator('.history-card').count(), 1);
  await desktopContext.close();

  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const mobile = await mobileContext.newPage();
  monitor(mobile, 'mobile');
  await mobile.goto(baseURL, { waitUntil: 'networkidle' });
  await mobile.getByRole('heading', { name: /Don’t just get the answer/ }).waitFor();
  await noHorizontalOverflow(mobile, 'mobile initial');
  assert.ok(await mobile.locator('.bottom-nav').isVisible());
  assert.ok(await mobile.locator('.mobile-quick-scan').isVisible());
  await mobile.screenshot({ path: 'artifacts/mobile-initial.png', fullPage: true });

  await mobile.locator('.sample-card').filter({ hasText: 'Accelerating from rest' }).click();
  await mobile.locator('.solve-button').click();
  await mobile.locator('.answer-card').waitFor({ timeout: 15000 });
  await mobile.locator('.answer-card').scrollIntoViewIfNeeded();
  await noHorizontalOverflow(mobile, 'mobile solution');
  await mobile.screenshot({ path: 'artifacts/mobile-solution.png', fullPage: false });
  await mobile.locator('.solution-footer').getByRole('button', { name: /Save for later/ }).click();
  await mobile.locator('.bottom-nav').getByRole('button', { name: /Saved/ }).click();
  await mobile.locator('.library-view').waitFor();
  assert.equal(await mobile.locator('.history-card').count(), 1);
  await noHorizontalOverflow(mobile, 'mobile saved');
  await mobile.screenshot({ path: 'artifacts/mobile-saved.png', fullPage: true });

  await mobile.locator('.bottom-nav').getByRole('button', { name: /Settings/ }).click();
  await mobile.getByRole('button', { name: /Install Kinetiq/ }).click();
  await mobile.getByRole('dialog', { name: 'Install Kinetiq' }).waitFor();
  await mobile.getByRole('button', { name: 'Got it' }).click();
  await mobileContext.close();

  const ocrContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const ocr = await ocrContext.newPage();
  monitor(ocr, 'ocr');
  await ocr.goto(baseURL, { waitUntil: 'networkidle' });
  await ocr.locator('input[aria-label="Choose a physics question image"]').setInputFiles('scripts/fixtures/physics-question.png');
  await ocr.waitForFunction(() => {
    const field = document.querySelector('#question-transcription');
    return field instanceof HTMLTextAreaElement && field.value.trim().length > 20;
  }, null, { timeout: 120000 });
  const transcription = await ocr.locator('#question-transcription').inputValue();
  console.log('OCR TRANSCRIPTION:\n' + transcription);
  await ocr.screenshot({ path: 'artifacts/ocr-ready.png', fullPage: true });
  await ocr.locator('.solve-button').click();
  await Promise.race([
    ocr.locator('.answer-card').waitFor({ timeout: 20000 }),
    ocr.locator('.error-message').waitFor({ timeout: 20000 })
  ]);
  if (await ocr.locator('.error-message').count()) {
    console.log('OCR SOLVE ERROR:', await ocr.locator('.error-message').innerText());
  }
  assert.equal(await ocr.locator('.error-message').count(), 0, 'OCR question should solve without an error');
  assert.equal(await ocr.locator('.answer-card').count(), 1, 'OCR question should produce an answer');
  console.log('OCR SOLVE RESULT:', await ocr.locator('.answer-card').innerText());
  assert.match(await ocr.locator('.answer-card').innerText(), /10 m\/s/);
  await ocr.screenshot({ path: 'artifacts/ocr-result.png', fullPage: true });

  await ocr.locator('.new-scan-button').click();
  await ocr.locator('input[aria-label="Choose a physics question image"]').setInputFiles('scripts/fixtures/physics-question.heic');
  await ocr.locator('.image-file').filter({ hasText: 'physics-question.heic' }).waitFor({ timeout: 30000 });
  await ocr.waitForFunction(() => {
    const field = document.querySelector('#question-transcription');
    return field instanceof HTMLTextAreaElement && field.value.trim().length > 20;
  }, null, { timeout: 120000 });
  console.log('HEIC OCR TRANSCRIPTION:\n' + await ocr.locator('#question-transcription').inputValue());
  await ocr.locator('.solve-button').click();
  await ocr.locator('.answer-card').waitFor({ timeout: 20000 });
  assert.match(await ocr.locator('.answer-card').innerText(), /10 m\/s/);
  console.log('HEIC SOLVE RESULT:', await ocr.locator('.answer-card').innerText());
  await ocr.screenshot({ path: 'artifacts/heic-result.png', fullPage: true });
  await ocrContext.close();

  console.log('BROWSER ERRORS:', JSON.stringify(errors, null, 2));
  console.log('FAILED REQUESTS:', JSON.stringify(failedRequests, null, 2));
  assert.deepEqual(errors, [], 'Browser console/page errors were reported');
  assert.deepEqual(failedRequests, [], 'Failed browser requests were reported');
  console.log('All browser checks passed.');
} finally {
  await browser.close();
}
