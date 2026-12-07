import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect as playwrightExpect } from '@playwright/test';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const expect = playwrightExpect.configure({ timeout: 15_000 });
const base = process.argv[2] ?? process.env.PETEY_TEST_URL ?? 'http://127.0.0.1:3000';
const output = process.argv[3];
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PETEY_BROWSER_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
});
const key = randomUUID();
const id = randomUUID();
const errors = [];
const writes = [];

async function screenshot(page, name) {
  if (output) await page.screenshot({ path: resolve(output, name), fullPage: true });
}

try {
  const context = await browser.newContext({ viewport: { width: 375, height: 844 }, isMobile: true,
    hasTouch: true, timezoneId: 'Asia/Yangon', reducedMotion: 'no-preference' });
  await context.addInitScript(({ key, id }) => {
    if (localStorage.getItem('petey-garden-key-v1') === null) {
      localStorage.setItem('petey-garden-key-v1', key);
      localStorage.setItem('petey-selected-plant-v1', id);
    }
  }, { key, id });
  const headers = { 'X-Petey-Garden': key };
  const seeded = await context.request.post(`${base}/api/v1/garden/plants`, {
    headers, data: { id, name: 'Milo', species_id: 'Monstera deliciosa', drainage: 'yes' },
  });
  assert(seeded.ok(), await seeded.text());
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/api/v1/garden/')) writes.push(request.url());
  });
  const modelGate = Promise.withResolvers();
  await page.route('**/characters/monstera-v3.glb', async (route) => {
    await modelGate.promise;
    await route.continue();
  }, { times: 1 });
  await page.clock.setFixedTime(new Date('2026-12-06T11:32:00Z'));
  await page.goto(base);
  const stage = page.getByRole('region', { name: 'Interactive plant companion stage' });
  const canvas = stage.locator('canvas[data-stage-model="monstera"]');
  const lamp = stage.getByRole('button', { name: 'Room lamp' });
  await expect(lamp).toBeVisible();
  await expect(stage.getByText('Good evening', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open soil checkup' })).toBeEnabled();
  modelGate.resolve();
  await canvas.waitFor({ state: 'visible', timeout: 30000 }).catch(async (error) => {
    await screenshot(page, 'sanctuary-model-load-failure.png');
    throw new Error(`Monstera GLB was unavailable. Browser errors: ${errors.join('; ')}`, { cause: error });
  });
  await expect(page.locator('canvas')).toHaveCount(1);
  const care = page.getByRole('region', { name: 'Plant care decision' });
  const primary = care.getByRole('button', { name: 'Open soil checkup' });
  const dock = stage.getByRole('button', { name: 'Companion controls' });
  const turnRight = stage.getByRole('button', { name: 'Turn pot right' });
  await expect(primary).toHaveCount(1);
  await expect(stage.getByRole('button', { name: 'Check plant', exact: true })).toHaveCount(0);
  await expect(primary).toHaveCSS('background-color', 'rgb(220, 232, 195)');
  await expect(primary).toHaveCSS('box-shadow', 'rgb(70, 86, 60) 0px 3px 0px 0px');
  await expect(turnRight).toBeHidden();
  assert(await stage.locator('.monstera-room-quote').evaluate((quote) =>
    getComputedStyle(quote).whiteSpace === 'normal' && quote.scrollWidth <= quote.clientWidth));
  await screenshot(page, 'sanctuary-evening-375.png');
  const windowControl = stage.getByRole('button', { name: 'Look out the window' });
  await windowControl.press('Enter');
  const atmosphere = stage.getByRole('dialog', { name: 'Outdoor weather atmosphere' });
  await expect(atmosphere).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(atmosphere).toBeHidden();
  await expect(windowControl).toBeFocused();
  await lamp.tap();
  await expect(lamp).toHaveAttribute('aria-pressed', 'true');
  await screenshot(page, 'sanctuary-lamp-375.png');
  const portrait = await canvas.boundingBox();
  await canvas.tap({ position: { x: portrait.width * 0.5, y: portrait.height * 0.71 } });
  await expect(dock).toHaveAttribute('aria-expanded', 'true');
  await expect(turnRight).toBeVisible();
  await stage.getByRole('button', { name: 'Greet Milo' }).tap();
  await expect(stage.getByRole('status')).toHaveText('Hello, Milo.');
  assert.deepEqual(writes, [], 'Room interactions must leave Garden records alone');

  await page.clock.setFixedTime(new Date());
  await primary.tap();
  const dialog = page.getByRole('dialog', { name: 'Milo' });
  await dialog.getByRole('radio', { name: 'Wet or soggy' }).check();
  await dialog.getByRole('button', { name: 'See next step' }).click();
  await expect(dialog.getByRole('heading', { name: 'Hold off on watering' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Save observation' }).click();
  await expect(dialog.getByText('Observation saved.', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(stage.getByRole('status')).toHaveText('Observation saved for Milo.');

  // A standing-water report is valid even when the owner has not checked the mix.
  await page.clock.setFixedTime(new Date());
  await care.getByRole('button', { name: 'Check moisture & drainage' }).tap();
  await dialog.getByRole('radio', { name: 'Wet or soggy' }).check();
  await dialog.getByRole('button', { name: 'See next step' }).click();
  await dialog.getByRole('button', { name: 'Answer follow-up' }).click();
  await dialog.getByRole('radio', { name: 'Yes', exact: true }).check();
  await dialog.getByRole('button', { name: 'See next step' }).click();
  await dialog.getByRole('button', { name: 'Edit observations', exact: true }).click();
  await dialog.getByRole('radio', { name: /haven’t checked/ }).check();
  await dialog.getByRole('button', { name: 'See next step' }).click();
  const confirmation = page.waitForRequest((request) => request.url().endsWith('/confirm'));
  await dialog.getByRole('button', { name: 'Save observation' }).click();
  const observed = (await confirmation).postDataJSON();
  assert.equal(observed.soil, 'unknown');
  assert.equal(observed.standing_water, 'yes');
  await expect(dialog.getByText('Observation saved.', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(stage.getByRole('status')).toHaveText('Observation saved for Milo.');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 800 });
  for (const label of ['Room lamp', 'Greet Milo', 'Turn pot left', 'Turn pot right', 'Reset pot view', 'Plant journal']) {
    await stage.getByRole('button', { name: label, exact: true }).tap({ trial: true });
  }
  await lamp.tap();
  await expect(lamp).toHaveAttribute('aria-pressed', 'false');
  await screenshot(page, 'sanctuary-320-dock.png');
  await turnRight.focus();
  await page.keyboard.press('Escape');
  await expect(dock).toBeFocused();
  await expect(turnRight).toBeHidden();
  await expect(dock).toHaveCSS('transition-duration', '0s');
  await dock.press('Enter');
  await expect(turnRight).toBeVisible();
  for (const width of [320, 375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  await expect(canvas).toHaveCount(1);
  const before = await canvas.evaluate((node) => node.width);
  assert(before > 0);
  const frame = async () => PNG.sync.read(await page.screenshot());
  const first = await frame();
  await stage.getByRole('button', { name: 'Turn pot right' }).click();
  await stage.getByRole('button', { name: 'Reset pot view' }).focus();
  const turned = await frame();
  const box = await canvas.boundingBox();
  let changed = 0;
  for (let y = Math.round(box.y + box.height * 0.25); y < box.y + box.height * 0.8; y++) {
    for (let x = Math.round(box.x + box.width * 0.3); x < box.x + box.width * 0.7; x++) {
      const offset = 4 * (y * first.width + x);
      if (Math.abs(first.data[offset + 1] - turned.data[offset + 1]) > 12) changed++;
    }
  }
  assert(changed > 100, 'Turning the pot should visibly change the 3D portrait');
  await stage.getByRole('button', { name: 'Reset pot view' }).press('Enter');
  await dock.press('Enter');
  await screenshot(page, 'sanctuary-evening-1440.png');
  await stage.getByRole('button', { name: 'Plant journal', exact: true }).click();
  const journal = page.getByRole('heading', { name: 'Care & observation history' });
  await expect(journal).toBeFocused();
  const start = page.getByRole('button', { name: 'Record a new leaf' });
  await expect(start).toBeEnabled();
  await start.click();
  await expect(page.getByRole('button', { name: 'Save new leaf' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(start).toBeFocused();
  assert(!writes.some((url) => url.endsWith('/milestones')), 'Opening or canceling the prompt must not write');
  await start.click();
  await screenshot(page, 'journal-new-leaf-confirm-1440.png');
  const returned = page.waitForResponse((response) => response.request().method() === 'POST'
    && response.url().endsWith('/milestones') && response.ok());
  await page.getByRole('button', { name: 'Save new leaf' }).click();
  await returned;
  await expect(page.getByRole('status').filter({ hasText: 'New leaf recorded.' })).toBeVisible();
  await expect(page.getByText('New leaf · Owner reported')).toHaveCount(1);
  await page.goto(`${base}/?action=profile&plant=${id}`);
  await expect(page.getByText('New leaf · Owner reported')).toHaveCount(1);
  await expect(page.getByText('Care & observation history', { exact: true })).toBeVisible();
  await screenshot(page, 'journal-new-leaf-saved-1440.png');

  const plantUrl = new URL(`/api/v1/garden/plants/${id}`, base);
  const corrected = await context.request.patch(plantUrl.href, {
    headers, data: { species_id: 'Epipremnum aureum' },
  });
  assert(corrected.ok(), await corrected.text());
  await page.reload();
  await expect(page.getByText('New leaf · Owner reported')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Record a new leaf' })).toHaveCount(0);
  const restored = await context.request.patch(plantUrl.href, {
    headers, data: { species_id: 'Monstera deliciosa' },
  });
  assert(restored.ok(), await restored.text());

  await page.goto(`${base}/?view=more`);
  await page.getByRole('button', { name: /Companion stage: 3D/ }).click();
  await page.goto(base);
  await expect(stage.getByRole('img', { name: /^Monstera — / })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(stage.getByRole('button', { name: 'Turn pot right' })).toBeHidden();
  await expect(care.getByRole('button', { name: 'Check moisture & drainage' })).toBeEnabled();
  await screenshot(page, 'sanctuary-illustration-1440.png');

  const readyId = randomUUID();
  const adopted = await context.request.post(`${base}/api/v1/garden/plants`, {
    headers, data: { id: readyId, name: 'Window Monstera', species_id: 'Monstera deliciosa', drainage: 'yes' },
  });
  assert(adopted.ok(), await adopted.text());
  const readyUrl = `${base}/api/v1/garden/plants/${readyId}`;
  const checkup = await context.request.get(`${readyUrl}/checkup`, { headers });
  assert(checkup.ok(), await checkup.text());
  const { based_on } = await checkup.json();
  const confirmed = await context.request.post(`${readyUrl}/assessments/${randomUUID()}/confirm`, {
    headers, data: { soil: 'dry', inspection_depth: 'recommended', standing_water: 'no', based_on,
      captured_at: new Date().toISOString() },
  });
  assert(confirmed.ok(), await confirmed.text());
  assert.equal((await confirmed.json()).status, 'ready');
  await page.evaluate((plantId) => localStorage.setItem('petey-selected-plant-v1', plantId), readyId);
  await page.setViewportSize({ width: 375, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(base);
  const guideButton = care.getByRole('button', { name: 'Watering guide' });
  await guideButton.scrollIntoViewIfNeeded();
  const guideBox = await guideButton.boundingBox();
  await page.mouse.move(guideBox.x + guideBox.width / 2, guideBox.y + guideBox.height / 2);
  await page.mouse.down();
  await expect(guideButton).toHaveCSS('translate', /3px$/);
  await page.mouse.up();
  const wateringGuide = page.getByRole('dialog', { name: 'How to water today' });
  await expect(wateringGuide.getByRole('heading', { name: 'How to water today' })).toBeFocused();
  await expect(wateringGuide.locator('.lv-sheet-dialog')).toHaveCSS('opacity', '1');
  await expect(wateringGuide.locator('.lv-sheet-dialog')).toHaveCSS('transform', 'none');
  await screenshot(page, 'watering-guide-375.png');
  await page.keyboard.press('Tab');
  await expect(wateringGuide.getByRole('button', { name: 'Close watering guide' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(wateringGuide).toBeHidden();
  await expect(guideButton).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(guideButton).toHaveCSS('transition-duration', '0s');
  assert.deepEqual(errors, []);
  console.log('Monstera room and tactile watering guide passed at 320, 375 and 1440px');
} finally {
  await browser.close();
}


