import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, rename } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect } from '@playwright/test';
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://127.0.0.1:3000';
const output = process.argv[3];
const viewport = { width: 390, height: 844 };
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PETEY_BROWSER_CHANNEL, args: ['--enable-unsafe-swiftshader'],
});

try {
  for (const [name, species, model] of [
    ['Aloe Vera', 'Aloe vera', 'aloe'], ['Milo', 'Monstera deliciosa', 'monstera'],
  ]) {
    const context = await browser.newContext({
      viewport, isMobile: true, hasTouch: true, reducedMotion: 'no-preference',
      ...(output ? { recordVideo: { dir: output, size: viewport } } : {}),
    });
    const id = randomUUID();
    const key = randomUUID();
    const path = base + '/api/v1/garden/plants';
    const headers = { 'X-Petey-Garden': key };
    const saved = await context.request.post(path, { headers, data: { id, name, species_id: species, drainage: 'yes' } });
    assert(saved.ok(), await saved.text());
    await context.addInitScript(({ key, id }) => {
      localStorage.setItem('petey-garden-key-v1', key);
      localStorage.setItem('petey-selected-plant-v1', id);
    }, { key, id });

    const page = await context.newPage();
    const writes = [];
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
      if (request.method() !== 'GET' && request.url().includes('/api/v1/garden/')) writes.push(request.url());
    });
    await page.goto(base);
    const stage = page.getByRole('region', { name: 'Interactive plant companion stage' });
    const canvas = stage.locator(`canvas[data-stage-model="${model}"]`);
    await expect(canvas).toBeVisible({ timeout: 30000 });
    const greet = stage.getByRole('button', { name: `Greet ${name}` });
    const zoomIn = stage.getByRole('button', { name: 'Zoom in plant' });
    await zoomIn.tap();
    await zoomIn.tap();
    await expect(zoomIn).toHaveAttribute('aria-disabled', 'true');
    if (model === 'monstera') {
      await expect.poll(() => stage.locator('.monstera-room-quote').evaluate(note => {
        const crest = note.getBoundingClientRect().top + parseFloat(getComputedStyle(note, '::before').top);
        return crest - note.closest('.monstera-room').querySelector('canvas').getBoundingClientRect().bottom;
      }), { message: 'The cloud crest clears the closest Monstera view' }).toBeGreaterThan(0);
    }
    if (output) await page.screenshot({ path: resolve(output, model + '-closest-zoom.png') });
    const originalCanvas = await canvas.elementHandle();
    const bounds = await canvas.boundingBox();
    for (const gesture of ['jump', 'love', 'spin', 'skip']) {
      if (gesture === 'jump') {
        await canvas.tap({ position: { x: bounds.width / 2, y: bounds.height * 0.71 } });
      } else {
        if (model === 'monstera' && !(await greet.isVisible())) {
          await stage.getByRole('button', { name: 'Companion controls' }).tap();
        }
        await greet.press('Enter');
      }
      await expect(canvas).toHaveAttribute('data-stage-gesture', gesture);
      await expect(canvas).toHaveAttribute('data-stage-gesture', 'idle');
    }
    assert(await originalCanvas.evaluate(node => node.isConnected));
    await originalCanvas.dispose();
    await expect(stage.locator('canvas')).toHaveCount(1);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(canvas).not.toHaveAttribute('data-stage-expression', 'sad');
    if (model === 'monstera' && !(await greet.isVisible())) {
      await stage.getByRole('button', { name: 'Companion controls' }).tap();
    }
    await greet.press('Enter');
    await expect(stage.getByRole('status')).toContainText(name);
    await expect(canvas).toHaveAttribute('data-stage-gesture', 'idle');
    await expect(canvas).toHaveAttribute('data-stage-expression', 'happy');
    assert.deepEqual(writes, [], 'Decorative greetings must leave care records untouched');

    if (model === 'monstera') {
      const checkup = await context.request.get(`${path}/${id}/checkup`, { headers });
      assert(checkup.ok(), await checkup.text());
      const record = await context.request.post(`${path}/${id}/assessments/${randomUUID()}/confirm`, {
        headers,
        data: { based_on: (await checkup.json()).based_on, captured_at: new Date().toISOString(),
          soil: 'dry', inspection_depth: 'recommended', standing_water: 'no' },
      });
      assert(record.ok(), await record.text());
      assert.equal((await record.json()).status, 'ready');
      await page.reload();
      await expect(canvas).toHaveAttribute('data-stage-expression', 'sad', { timeout: 30000 });
      if (output) await page.screenshot({ path: resolve(output, 'monstera-confirmed-dry.png') });
    }
    assert.deepEqual(errors, []);
    const video = page.video();
    await context.close();
    if (output && video) await rename(await video.path(), resolve(output, model + '-play.webm'));
    console.log(`${name}: closest zoom, touch, keyboard, four gestures, reduced motion and care isolation passed.`);
  }
} finally {
  await browser.close();
}
