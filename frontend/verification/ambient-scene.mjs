import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect } from '@playwright/test';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const base = (process.argv[2] ?? process.env.PETEY_TEST_URL ?? 'http://127.0.0.1:3000').replace(/\/+$/, '');
const output = process.argv[3];
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PETEY_BROWSER_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
});
const key = randomUUID();
const aloe = randomUUID();
const monstera = randomUUID();
const errors = [];
const writes = [];

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Yangon' });
  for (const [id, name, species_id] of [[aloe, 'Window Aloe', 'Aloe vera'], [monstera, 'Milo', 'Monstera deliciosa']]) {
    const result = await context.request.post(`${base}/api/v1/garden/plants`, {
      headers: { 'X-Petey-Garden': key },
      data: { id, name, species_id, drainage: 'yes' },
    });
    assert(result.ok(), `Seeding ${species_id} failed (${result.status()}): ${await result.text()}`);
  }
  await context.addInitScript(({ key, aloe }) => {
    if (!localStorage.getItem('petey-garden-key-v1')) {
      localStorage.setItem('petey-garden-key-v1', key);
      localStorage.setItem('petey-selected-plant-v1', aloe);
    }
  }, { key, aloe });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.method() !== 'GET' && request.url().includes('/api/v1/garden/')) writes.push(request.url());
  });
  await page.clock.setFixedTime(new Date('2026-12-07T03:30:00Z'));
  await page.goto(base);
  const stage = page.getByRole('region', { name: 'Interactive plant companion stage' });
  const light = stage.locator('.weather-ambient-light');
  const atmosphere = page.getByRole('button', { name: 'Outdoor weather atmosphere settings' });
  const settings = stage.getByRole('dialog', { name: 'Outdoor weather atmosphere' });
  const pause = settings.getByRole('button', { name: 'Pause scene motion' });
  await expect(page.locator('header').getByRole('button', { name: 'Pause scene motion' })).toHaveCount(0);
  await expect(stage.locator('canvas[data-stage-model="aloe"]')).toBeVisible({ timeout: 30000 });
  await expect(stage.locator('canvas')).toHaveCount(1);
  await expect(light).toHaveCSS('animation-play-state', 'running');
  const initialTime = await light.evaluate(node => Number(node.getAnimations()[0]?.currentTime));
  await expect.poll(() => light.evaluate(node => Number(node.getAnimations()[0]?.currentTime))).toBeGreaterThan(initialTime);

  const bough = stage.locator('.weather-bough').first();
  const initialSway = await bough.evaluate(node => getComputedStyle(node).transform);
  await expect.poll(() => bough.evaluate(node => getComputedStyle(node).transform)).not.toBe(initialSway);

  await atmosphere.press('Enter');
  await pause.press('Enter');
  await expect(pause).toBeFocused();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  await expect(light).toHaveCSS('animation-play-state', 'paused');
  await expect(bough).toHaveCSS('animation-play-state', 'paused');
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();
  async function lightFrame(time) {
    await light.evaluate((node, time) => { node.getAnimations()[0].currentTime = time; }, time);
    return PNG.sync.read(await stage.screenshot());
  }
  const first = await lightFrame(0);
  const next = await lightFrame(16000);
  let changes = 0;
  for (let y = 0; y < first.height * 0.45; y++) {
    for (let x = 0; x < first.width * 0.28; x++) {
      const index = (y * first.width + x) * 4;
      if (Math.abs(first.data[index + 1] - next.data[index + 1]) > 2) changes++;
    }
  }
  assert(changes > 100, 'Moving greenhouse light must change rendered background pixels');
  await atmosphere.press('Enter');
  await pause.press('Enter');
  await page.keyboard.press('Escape');
  await expect(light).toHaveCSS('animation-play-state', 'running');

  await page.evaluate(() => { document.body.style.minHeight = '240vh'; window.scrollTo({ top: 1200, behavior: 'instant' }); });
  await expect(light).toHaveCSS('animation-play-state', 'paused');
  await page.evaluate(() => { window.scrollTo({ top: 0, behavior: 'instant' }); document.body.style.removeProperty('min-height'); });
  await expect(light).toHaveCSS('animation-play-state', 'running');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(light).toHaveCSS('animation-play-state', 'paused');
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await expect(light).toHaveCSS('animation-play-state', 'running');

  if (output) {
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await page.screenshot({ path: resolve(output, `aloe-greenhouse-${width}.png`) });
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.lv-plant-switcher-btn').click();
  await page.getByRole('group', { name: 'Switch active plant' }).getByRole('button', { name: /Milo/ }).click();
  await expect(stage.locator('canvas[data-stage-model="monstera"]')).toBeVisible({ timeout: 30000 });
  await expect(stage.locator('.weather-glass-ribs')).toHaveCount(0);
  const windowControl = stage.getByRole('button', { name: 'Look out the window' });
  await windowControl.click();
  const weather = stage.getByRole('dialog', { name: 'Outdoor weather atmosphere' });
  await weather.getByRole('button', { name: 'Rain & Monsoon', exact: true }).click();
  await weather.getByRole('button', { name: /Botanical Sunshower/ }).click();
  await page.keyboard.press('Escape');
  const rain = stage.locator('.monstera-room-window .weather-window-rain');
  await expect(rain).toBeVisible();
  await expect(rain).toHaveCSS('animation-play-state', 'running');
  if (output) {
    await rain.evaluate(node => { node.getAnimations()[0].currentTime = 1100; });
    await page.screenshot({ path: resolve(output, 'monstera-rain-390.png') });
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(rain).toHaveCSS('animation-name', 'none');
  await expect(bough).toHaveCSS('animation-name', 'none');
  await expect(light).toHaveCSS('animation-name', 'none');
  await windowControl.click();
  await expect(settings).toBeVisible();
  await expect(pause).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => localStorage.setItem('petey-disable-3d-v1', '1'));
  await page.reload();
  await expect(stage.locator('canvas')).toHaveCount(0);
  await expect(stage.getByRole('img', { name: /^Monstera —/ })).toBeVisible();
  await expect(light).toHaveCSS('animation-play-state', 'running');
  assert.deepEqual(errors, []);
  assert.deepEqual(writes, []);
  console.log('Living backdrop rendered, paused on request and when hidden, honored reduced motion and worked in 2D.');
} finally {
  await browser.close();
}
