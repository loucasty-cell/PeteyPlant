import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, rename } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect } from '@playwright/test';
import { chromium } from 'playwright';

const base = (process.argv[2] ?? process.env.PETEY_TEST_URL ?? 'http://127.0.0.1:3000').replace(/\/+$/, '');
const output = process.argv[3];
const browser = await chromium.launch({
  channel: process.env.PETEY_BROWSER_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
});
const key = randomUUID();
const id = randomUUID();
const name = 'Aloe Vera';

try {
  if (output) await mkdir(output, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 614, height: 678 }, reducedMotion: 'no-preference',
    ...(output ? { recordVideo: { dir: output, size: { width: 614, height: 678 } } } : {}),
  });
  await context.addInitScript(({ key, id }) => {
    localStorage.setItem('petey-garden-key-v1', key);
    localStorage.setItem('petey-selected-plant-v1', id);
  }, { key, id });
  const saved = await context.request.post(`${base}/api/v1/garden/plants`, {
    headers: { 'X-Petey-Garden': key },
    data: { id, name, species_id: 'Aloe vera', drainage: 'yes' },
  });
  assert(saved.ok(), await saved.text());
  const page = await context.newPage();
  const errors = [];
  const writes = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.method() !== 'GET' && request.url().includes('/api/v1/garden/')) writes.push(request.url());
  });
  await page.goto(base);
  const stage = page.getByRole('region', { name: 'Interactive plant companion stage' });
  const note = stage.getByRole('group', { name: 'Note from Aloe Vera' });
  const canvas = stage.locator('canvas[data-stage-model="aloe"]');
  const greet = stage.getByRole('button', { name: 'Greet Aloe Vera' });
  await expect(canvas).toBeVisible({ timeout: 30000 });
  await expect(note).toContainText('before deciding whether to water');
  if (output) await page.screenshot({ path: resolve(output, 'aloe-comment-614.png') });
  const capture = await canvas.evaluateHandle(async (canvas) => {
    const stream = canvas.captureStream();
    const video = document.createElement('video');
    video.muted = true;
    video.srcObject = stream;
    const sample = document.createElement('canvas');
    const drawing = sample.getContext('2d', { willReadFrequently: true });
    const heights = [];
    await video.play();
    sample.width = Math.floor(video.videoWidth * 0.4);
    sample.height = Math.floor(video.videoHeight * 0.6);
    let frame;
    function measure() {
      drawing.drawImage(video, Math.floor(video.videoWidth * 0.3), 0,
        sample.width, sample.height, 0, 0, sample.width, sample.height);
      const { data } = drawing.getImageData(0, 0, sample.width, sample.height);
      for (let y = 0; y < sample.height; y++) {
        let count = 0;
        for (let x = 0; x < sample.width; x++) {
          const offset = (y * sample.width + x) * 4;
          const green = data[offset + 1];
          if (data[offset + 3] > 127 && green >= data[offset] + 11 && green >= data[offset + 2] + 5 && green >= 50) count++;
        }
        if (count >= 5) {
          heights.push(y);
          if (heights.length > 120) heights.shift();
          break;
        }
      }
      frame = video.requestVideoFrameCallback(measure);
    }
    frame = video.requestVideoFrameCallback(measure);
    return { heights, stop() {
      video.cancelVideoFrameCallback(frame);
      stream.getTracks().forEach(track => track.stop());
    } };
  });
  try {
    await expect.poll(() => capture.evaluate(({ heights }) => heights.length)).toBeGreaterThan(2);
    const before = await capture.evaluate(({ heights }) => heights.at(-1));
    await capture.evaluate(({ heights }) => { heights.length = 0; });
    await greet.press('Enter');
    await expect(stage.getByRole('status')).toHaveText('Hello, Aloe Vera.');
    await expect.poll(() => capture.evaluate(({ heights }) => Math.min(Infinity, ...heights)),
      { message: 'Aloe visibly lifts during the greeting', timeout: 5000 }).toBeLessThan(before - 3);
  } finally {
    await capture.evaluate(({ stop }) => stop());
    await capture.dispose();
  }
  await page.evaluate(() => window.scrollTo({ top: 120, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect.poll(() => page.locator('.hs-toolbar-scroll-edge').evaluate(node => Number(getComputedStyle(node).opacity)))
    .toBeGreaterThan(0.5);
  await expect.poll(() => stage.locator('.lv-stage-weather').evaluate(node =>
    new DOMMatrix(getComputedStyle(node).transform).m42)).toBeGreaterThan(2);
  await context.close();
  const video = page.video();
  if (output && video) await rename(await video.path(), resolve(output, 'aloe-character-motion.webm'));

  const touch = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  await touch.addInitScript(({ key, id }) => {
    localStorage.setItem('petey-garden-key-v1', key);
    localStorage.setItem('petey-selected-plant-v1', id);
  }, { key, id });
  const phone = await touch.newPage();
  phone.on('pageerror', error => errors.push(error.message));
  phone.on('request', request => {
    if (request.method() !== 'GET' && request.url().includes('/api/v1/garden/')) writes.push(request.url());
  });
  await phone.goto(base);
  const mobile = phone.locator('canvas[data-stage-model="aloe"]');
  const mobileNote = phone.getByRole('group', { name: 'Note from Aloe Vera' });
  for (const [width, height] of [[320, 844], [390, 844], [614, 678], [1440, 844]]) {
    await phone.setViewportSize({ width, height });
    await expect(mobile).toBeVisible({ timeout: 30000 });
    await expect(mobileNote).toContainText('before deciding whether to water');
    assert(await mobileNote.locator('.lv-companion-note-copy').evaluate(node =>
      getComputedStyle(node).whiteSpace === 'normal' && node.scrollWidth <= node.clientWidth));
    await expect.poll(async () => {
      const portrait = await mobile.boundingBox();
      const card = await mobileNote.boundingBox();
      return portrait.y + portrait.height - card.y;
    }, { message: 'Portrait must settle above the note at ' + width + 'px' }).toBeLessThanOrEqual(1);
    const card = await mobileNote.boundingBox();
    if (width < 1024) {
      const care = await phone.getByRole('region', { name: 'Plant care decision' }).boundingBox();
      assert(card.y + card.height <= care.y + 1, `Care overlaps the note at ${width}px`);
      assert(await mobileNote.evaluate(node => {
        const { right, bottom } = node.getBoundingClientRect();
        return node.contains(document.elementFromPoint(right - 12, bottom - 8));
      }), `The note is clipped at ${width}px`);
    }
    assert(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (output) await phone.screenshot({ path: resolve(output, `aloe-${width}.png`) });
  }
  await phone.setViewportSize({ width: 390, height: 844 });
  await phone.evaluate(() => window.scrollTo({ top: 120, behavior: 'instant' }));
  await expect(phone.locator('.hs-toolbar-scroll-edge')).toHaveCSS('opacity', '0');
  await expect(phone.locator('.lv-stage-weather')).toHaveCSS('transform', 'none');
  const tapGreet = phone.getByRole('button', { name: 'Greet Aloe Vera' });
  await tapGreet.scrollIntoViewIfNeeded();
  const rest = await mobile.screenshot();
  await tapGreet.tap();
  await expect(phone.locator('.stage-toast')).toHaveText('Hello, Aloe Vera.');
  await expect(phone.locator('.stage-toast')).toBeHidden();
  assert((await mobile.screenshot()).equals(rest), 'Reduced motion should preserve the rendered pose');
  assert.deepEqual(writes, []);
  assert.deepEqual(errors, []);
  console.log('Aloe note, rendered keyboard greeting, mobile touch, reduced motion and Motion scroll effects passed.');
} finally {
  await browser.close();
}
