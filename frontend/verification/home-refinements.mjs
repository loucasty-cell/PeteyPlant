import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect } from '@playwright/test';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const base = (process.argv[2] ?? process.env.PETEY_TEST_URL ?? 'http://127.0.0.1:3000').replace(/\/+$/, '');
const output = process.argv[3];
const browser = await chromium.launch({
  channel: process.env.PETEY_BROWSER_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
});

function changedPixels(before, after) {
  const a = PNG.sync.read(before);
  const b = PNG.sync.read(after);
  assert.equal(a.width, b.width);
  assert.equal(a.height, b.height);
  let count = 0;
  for (let y = Math.floor(a.height * 0.25); y < a.height * 0.9; y++) {
    for (let x = Math.floor(a.width * 0.31); x < a.width * 0.69; x++) {
      const at = (y * a.width + x) * 4;
      if (Math.abs(a.data[at] - b.data[at]) + Math.abs(a.data[at + 1] - b.data[at + 1]) +
          Math.abs(a.data[at + 2] - b.data[at + 2]) > 45) count++;
    }
  }
  return count;
}

try {
  if (output) await mkdir(output, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  const key = randomUUID();
  const aloe = randomUUID();
  const peacockId = randomUUID();
  for (const [id, name, species_id] of [
    [aloe, 'Aloe Vera', 'Aloe vera'],
    [randomUUID(), 'Milo', 'Monstera deliciosa'],
    [peacockId, 'Peacock', 'Goeppertia makoyana'],
    [randomUUID(), 'African violet', 'Streptocarpus ionanthus'],
  ]) {
    const saved = await context.request.post(base + '/api/v1/garden/plants', {
      headers: { 'X-Petey-Garden': key }, data: { id, name, species_id, drainage: 'yes' },
    });
    assert(saved.ok(), await saved.text());
  }
  await context.addInitScript(({ key, aloe }) => {
    if (localStorage.getItem('petey-garden-key-v1')) return;
    localStorage.setItem('petey-garden-key-v1', key);
    localStorage.setItem('petey-selected-plant-v1', aloe);
  }, { key, aloe });
  const page = await context.newPage();
  const errors = [];
  const writes = [];
  const modelRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.method() !== 'GET' && request.url().includes('/api/v1/garden/')) writes.push(request.url());
    if (new URL(request.url()).pathname.endsWith('.glb')) modelRequests.push(request.url());
  });
  await page.goto(base);
  const stage = page.getByRole('region', { name: 'Interactive plant companion stage' });
  const zoom = stage.getByRole('group', { name: 'Companion zoom' });
  const zoomIn = zoom.getByRole('button', { name: 'Zoom in plant' });
  const zoomOut = zoom.getByRole('button', { name: 'Zoom out plant' });
  const model = (id) => stage.locator('canvas[data-stage-model="' + id + '"]');
  const aloeCanvas = model('aloe');
  await expect(aloeCanvas).toBeVisible({ timeout: 30000 });
  const navigation = page.getByRole('navigation', { name: 'Primary mobile navigation' });
  const homeTab = navigation.getByRole('button', { name: 'Home', exact: true });
  const gardenTab = navigation.getByRole('button', { name: 'My Garden' });
  const moreTab = navigation.getByRole('button', { name: 'More' });
  const homeCanvas = await aloeCanvas.elementHandle();
  await gardenTab.tap();
  const peacock = page.getByRole('listitem', { name: 'Peacock', exact: true });
  await peacock.getByRole('button', { name: 'Profile' }).click();
  await expect(page.getByRole('heading', { name: 'Peacock', exact: true })).toBeVisible();
  await homeTab.tap();
  await expect(page.locator('.lv-plant-switcher-btn')).toHaveText('Aloe Vera');
  await expect(aloeCanvas, 'Reading a different profile must leave Aloe on Home').toBeVisible();
  assert(await homeCanvas.evaluate(node => node.isConnected));
  await homeCanvas.dispose();

  await moreTab.tap();
  await page.getByRole('button', { name: 'Try development preview' }).click();
  await homeTab.tap();
  await page.locator('.lv-plant-switcher-btn').click();
  await page.getByRole('group', { name: 'Switch active plant' }).getByRole('button', { name: /Sunny Snake/ }).click();
  await expect(model('snake-plant')).toBeVisible({ timeout: 30000 });
  assert.equal(await page.evaluate(() => localStorage.getItem('petey-selected-plant-v1')), aloe,
    'Sample pots must never overwrite the saved real companion');
  await page.getByRole('button', { name: 'Exit preview', exact: true }).click();
  await expect(aloeCanvas).toBeVisible({ timeout: 30000 });

  const plantsUrl = '**/api/v1/garden/plants';
  await page.route(plantsUrl, async route => {
    const response = await route.fetch();
    const records = await response.json();
    await route.fulfill({ response, json: records.filter(plant => plant.id !== aloe) });
  }, { times: 1 });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(stage.getByText('Selected plant unavailable')).toBeVisible();
  await expect(stage.locator('canvas')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Choose a plant for Home' })).toBeVisible();
  assert.equal(await page.evaluate(() => localStorage.getItem('petey-selected-plant-v1')), aloe);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(aloeCanvas).toBeVisible({ timeout: 30000 });

  await expect(zoom.getByRole('button')).toHaveCount(2);
  await expect(stage.getByRole('combobox')).toHaveCount(0);
  await expect(zoomOut).toHaveAttribute('aria-disabled', 'false');
  await expect(zoomIn).toHaveCSS('border-radius', '50%');
  await expect(zoomIn).toHaveCSS('backdrop-filter', 'blur(8px)');
  const original = await aloeCanvas.screenshot();
  await zoomOut.tap();
  await expect(zoomOut).toHaveAttribute('aria-disabled', 'true');
  await expect.poll(async () => changedPixels(original, await aloeCanvas.screenshot())).toBeGreaterThan(500);
  await zoomIn.tap();
  await expect.poll(async () => changedPixels(original, await aloeCanvas.screenshot())).toBeLessThan(100);
  await zoomIn.press('Enter');
  await zoomIn.press('Enter');
  await zoomIn.press('Enter');
  await expect(zoomIn).toHaveAttribute('aria-disabled', 'true');
  await expect(zoomIn).toBeFocused();
  if (output) await page.screenshot({ path: resolve(output, 'aloe-closeup-mobile.png') });

  const originalCanvas = await aloeCanvas.elementHandle();
  assert(originalCanvas);
  for (const [width, height] of [[320, 844], [614, 678], [1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => stage.evaluate(node => {
      const note = node.querySelector('.lv-companion-note');
      const cloudTop = note.getBoundingClientRect().top + parseFloat(getComputedStyle(note, '::before').top);
      return cloudTop - node.querySelector('canvas').getBoundingClientRect().bottom;
    }), { message: `Maximum zoom must clear the note at ${width}px` }).toBeGreaterThanOrEqual(0);
    await stage.getByRole('button', { name: 'Greet Aloe Vera' }).click({ trial: true });
    await expect(zoomIn).toHaveAttribute('aria-disabled', 'true');
  }
  const zoomedPortrait = await aloeCanvas.screenshot();
  const requestsBeforeNavigation = modelRequests.length;
  for (const destination of ['My Garden', 'Open Petey Lens camera identification', /^Care\b/, 'More']) {
    const tab = navigation.getByRole('button', { name: destination });
    await tab.tap();
    await expect(tab).toHaveAttribute('aria-current', 'page');
    await expect(stage).toBeHidden();
    assert.equal(await originalCanvas.evaluate(node => node.closest('[data-scene-motion]').dataset.sceneMotion), 'paused');
    await navigation.getByRole('button', { name: 'Home', exact: true }).tap();
    await expect(aloeCanvas).toBeVisible({ timeout: 30000 });
    assert(await originalCanvas.evaluate(node => node.isConnected), 'Returning Home replaced the companion canvas');
    await expect(stage.locator('canvas')).toHaveCount(1);
    await expect(zoomIn).toHaveAttribute('aria-disabled', 'true');
    await expect.poll(async () => changedPixels(zoomedPortrait, await aloeCanvas.screenshot())).toBeLessThan(100);
  }
  assert.equal(modelRequests.length, requestsBeforeNavigation, 'Tab visits must not reload the selected GLB');
  await originalCanvas.dispose();
  await zoomIn.focus();

  await page.keyboard.press('Tab');
  await expect(zoomOut).toBeFocused();
  await page.keyboard.press('Enter');
  await zoomOut.press('Enter');
  await zoomOut.press('Enter');
  await expect(zoomOut).toHaveAttribute('aria-disabled', 'true');
  await zoomIn.press('Enter');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const note = stage.getByRole('group', { name: 'Note from Aloe Vera' });
  await expect(note).toBeVisible();
  await expect(note.locator('.lv-companion-note-copy')).toHaveCSS('font-size', '16px');
  await expect.poll(() => note.evaluate(node => getComputedStyle(node, '::before').backgroundImage))
    .toMatch(/companion-cloud.*\.svg|data:image\/svg\+xml/);
  await expect(note.locator('.lv-companion-note-copy')).toHaveCSS('color', 'rgb(32, 54, 90)');
  await expect(note.locator(':scope > div')).toHaveCSS('box-shadow', 'none');
  await expect.poll(() => note.evaluate(node => getComputedStyle(node, '::before').animationName))
    .toBe('companion-cloud-settle');
  if (output) await page.screenshot({ path: resolve(output, 'cloud-note-mobile.png') });
  const poses = new Set();
  await expect.poll(async () => {
    poses.add(await aloeCanvas.getAttribute('data-stage-expression'));
    assert(!poses.has('sad'), 'An unassessed plant must not present a thirsty expression');
    return [...poses].filter(value => value && value !== 'neutral').length;
  }, { timeout: 90000, intervals: [220] }).toBe(5);
  await stage.getByRole('button', { name: 'Greet Aloe Vera' }).click();
  await expect(stage.getByRole('status')).toHaveText('Hello, Aloe Vera.');
  const puff = note.locator('.lv-greeting-puff');
  await expect(puff).toHaveCSS('animation-name', 'companion-cloud-greeting');
  const firstPuff = await puff.elementHandle();
  await stage.getByRole('button', { name: 'Greet Aloe Vera' }).press('Enter');
  assert.equal(await firstPuff.evaluate(node => node.isConnected), false);
  await expect(puff).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(aloeCanvas).toHaveAttribute('data-stage-gesture', 'idle');
  assert.equal(await note.evaluate(node => getComputedStyle(node, '::before').animationName), 'none');
  await stage.getByRole('button', { name: /Switch nature theme/ }).click();
  await expect(stage.getByRole('status')).toContainText('Nature biome');
  await expect(puff).toHaveCount(0);

  for (const [name, id] of [['Milo', 'monstera'], ['Peacock', 'peacock-plant'], ['African violet', 'african-violet']]) {
    await page.locator('.lv-plant-switcher-btn').click();
    await page.getByRole('group', { name: 'Switch active plant' }).getByRole('button', { name: new RegExp(name, 'i') }).click();
    const canvas = model(id);
    await expect(canvas).toBeVisible({ timeout: 30000 });
    await expect(zoomOut).toHaveAttribute('aria-disabled', 'false');
    await expect(canvas).toHaveAttribute('data-stage-expression', 'neutral');
    assert.equal(await stage.locator('canvas').count(), 1);
    if (id === 'monstera') {
      await expect.poll(() => stage.locator('.monstera-room-quote').evaluate(node =>
        getComputedStyle(node, '::before').backgroundImage)).toMatch(/companion-cloud.*\.svg|data:image\/svg\+xml/);
      const fieldNote = page.locator('[data-field-note] .lv-care-decision');
      await expect(fieldNote).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      assert.match(await fieldNote.evaluate(node => getComputedStyle(node, '::before').borderImageSource),
        /companion-cloud.*\.svg|data:image\/svg\+xml/);
      assert.match(await fieldNote.evaluate(node => getComputedStyle(node, '::before').filter), /^drop-shadow/);
      await zoomIn.press('Enter');
      await expect(zoomOut).toHaveAttribute('aria-disabled', 'false');
      await stage.getByRole('button', { name: 'Companion controls' }).click();
      await stage.getByRole('button', { name: 'Reset pot view' }).click();
      await expect(zoomOut).toHaveAttribute('aria-disabled', 'false');
      await expect(zoomIn).toHaveAttribute('aria-disabled', 'false');
      await stage.getByRole('button', { name: 'Companion controls' }).press('Escape');
      if (output) await page.screenshot({ path: resolve(output, 'monstera-room-mobile.png') });
    }
  }

  await page.locator('.lv-plant-switcher-btn').click();
  await page.getByRole('group', { name: 'Switch active plant' }).getByRole('button', { name: /Aloe Vera/ }).click();
  const releaseModel = Promise.withResolvers();
  const slowModel = '**/peacock-plant-v1.glb';
  await page.route(slowModel, async route => {
    await releaseModel.promise;
    await route.continue();
  }, { times: 1 });
  const lateResponse = page.waitForResponse(slowModel, { timeout: 30000 });
  await page.locator('.lv-plant-switcher-btn').click();
  await page.getByRole('group', { name: 'Switch active plant' }).getByRole('button', { name: /Peacock/ }).click();
  try {
    await expect(stage.getByRole('img', { name: /Peacock plant/i })).toBeVisible();
    await expect(stage.locator('canvas')).toBeHidden();
    await page.locator('.lv-plant-switcher-btn').click();
    await page.getByRole('group', { name: 'Switch active plant' }).getByRole('button', { name: /Aloe Vera/ }).click();
    await expect(aloeCanvas).toBeVisible({ timeout: 30000 });
  } finally {
    releaseModel.resolve();
    const response = await lateResponse;
    assert(response.ok(), 'The interrupted GLB should finish successfully');
    assert.equal(await response.finished(), null);
  }
  await expect(stage.locator('canvas')).toHaveCount(1);
  await expect(aloeCanvas).toBeVisible();
  assert.deepEqual(writes, []);
  const care = page.getByRole('region', { name: 'Plant care decision' });
  const watered = care.getByRole('button', { name: 'Already watered' });
  await expect(watered.locator('.lv-watered-icon')).toBeVisible();
  await expect(watered).toHaveCSS('background-image', /linear-gradient/);
  await expect(watered).toHaveCSS('color', 'rgb(255, 253, 245)');
  assert.match(await watered.evaluate(node => getComputedStyle(node, '::after').clipPath), /^polygon/);
  const symptoms = care.getByRole('button', { name: 'Symptom check' });
  const nav = page.getByRole('navigation', { name: 'Primary mobile navigation' });
  const home = nav.getByRole('button', { name: 'Home', exact: true });
  await expect(home).toHaveAttribute('aria-current', 'page');
  for (const width of [320, 390, 614]) {
    await page.setViewportSize({ width, height: width === 614 ? 678 : 844 });
    await expect(watered).toHaveCSS('font-size', '15px');
    await expect(symptoms).toHaveCSS('background-image', /linear-gradient/);
    assert((await watered.boundingBox()).height >= 44);
    assert((await symptoms.boundingBox()).height >= 44);
    if (width === 320) {
      const enlarged = await page.addStyleTag({ content: '.lv-companion-note p { font-size: 2rem !important; }' });
      assert(await note.evaluate(node => {
        const copy = node.querySelector('.lv-companion-note-copy');
        const text = document.createRange();
        text.selectNodeContents(copy);
        const content = text.getBoundingClientRect();
        const button = node.querySelector('button').getBoundingClientRect();
        return content.right <= button.left && content.bottom <= node.getBoundingClientRect().bottom;
      }), 'Enlarged cloud text must fit beside the greeting action at 320px');
      await enlarged.evaluate(style => style.remove());
    }
    assert(await note.evaluate(node => {
      const crestTop = node.getBoundingClientRect().top + parseFloat(getComputedStyle(node, '::before').top);
      const portraitBottom = node.closest('.companion-stage').querySelector('.lv-stage-portrait').getBoundingClientRect().bottom;
      return crestTop >= portraitBottom - 1;
    }), `Cloud must clear the plant portrait at ${width}px`);
    if (output && width === 614) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.screenshot({ path: resolve(output, 'cloud-note-614.png') });
      await care.locator('.lv-care-decision').screenshot({ path: resolve(output, 'watered-care-card.png') });
    }
    await symptoms.scrollIntoViewIfNeeded();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (output && width !== 320) {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.screenshot({ path: resolve(output, 'care-and-nav-' + width + '.png') });
    }
  }

  await symptoms.press('Enter');
  await expect(page.getByRole('button', { name: 'Close checkup' })).toBeVisible();
  await page.getByRole('button', { name: 'Close checkup' }).click();
  await nav.getByRole('button', { name: 'My Garden' }).tap();
  await expect(nav.getByRole('button', { name: 'My Garden' })).toHaveAttribute('aria-current', 'page');
  await home.tap();
  await expect(home).toHaveAttribute('aria-current', 'page');
  assert.deepEqual(writes, []);
  await watered.click();
  await expect(care.getByText(/Watering logged|Watering recorded|Action recorded/i).first()).toBeVisible();
  assert.equal(writes.length, 1);
  const snapshot = await context.request.get(base + '/api/v1/garden/plants', { headers: { 'X-Petey-Garden': key } });
  assert(snapshot.ok(), await snapshot.text());
  const persisted = (await snapshot.json()).find(plant => plant.id === aloe);
  assert.equal(persisted.history.filter(event => event.kind === 'watered').length, 1);

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(nav).toBeHidden();
  await expect(stage.locator('.stage-toast')).toBeHidden();
  await expect.poll(() => aloeCanvas.evaluate(node => node.width / node.height))
    .toBeCloseTo(await stage.locator('.lv-stage-portrait').evaluate(node => node.clientWidth / node.clientHeight), 1);
  if (output) await page.screenshot({ path: resolve(output, 'home-desktop.png') });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/*.glb', route => route.abort('failed'));
  await page.reload();
  const procedural = stage.locator('canvas[data-stage-renderer="ready"]');
  await expect(procedural).toHaveAttribute('data-stage-expression', 'smiling', { timeout: 15000 });
  await expect(procedural).not.toHaveAttribute('data-stage-model', /.+/);
  if (output) await page.screenshot({ path: resolve(output, 'procedural-aloe-mobile.png') });

  await page.setViewportSize({ width: 320, height: 620 });
  await page.evaluate(() => localStorage.setItem('petey-disable-3d-v1', '1'));
  await page.reload();
  const activeName = page.locator('.lv-plant-switcher-btn > span');
  await expect(activeName).toHaveText('Aloe Vera');
  await expect(activeName).toHaveCSS('white-space', 'nowrap');
  assert(await activeName.evaluate(name => name.scrollWidth <= name.clientWidth));
  const fallback = stage.locator('.stage-fallback-portrait');
  await expect(fallback).toBeVisible();
  await expect(fallback).toHaveCSS('overflow', 'hidden');
  const frame = await fallback.boundingBox();
  await expect(fallback.locator(':scope > div')).toHaveCSS('scale', '1.12');
  await zoomIn.press('Enter');
  await zoomIn.press('Enter');
  await expect(fallback.locator(':scope > div')).toHaveCSS('scale', '1.32');
  assert.deepEqual(await fallback.boundingBox(), frame);
  await expect(stage.locator('.stage-fallback-caption')).toBeVisible();
  if (output) await page.screenshot({ path: resolve(output, 'static-zoom-320.png') });
  await expect(stage.locator('canvas')).toHaveCount(0);

  const legacySampleId = randomUUID();
  await page.evaluate(id => {
    sessionStorage.setItem('petey-dev-preview-plants-v1', JSON.stringify([{ id }]));
    localStorage.setItem('petey-selected-plant-v1', id);
  }, legacySampleId);
  await page.reload();
  const liveIds = (await snapshot.json()).map(plant => plant.id);
  await expect.poll(async () => liveIds.includes(await page.evaluate(
    () => localStorage.getItem('petey-selected-plant-v1'),
  ))).toBe(true);
  await expect(stage.getByText('Selected plant unavailable')).toHaveCount(0);

  await page.goto(`${base}/?plant=${peacockId}&action=care`);
  await expect(page.locator('.lv-plant-switcher-btn')).toHaveText('Peacock');
  const profileUrl = `${base}/?plant=${aloe}&action=profile`;
  await page.goto(profileUrl);
  await expect(page.getByRole('heading', { name: 'Aloe Vera', exact: true })).toBeVisible();
  await homeTab.tap();
  await expect(page.locator('.lv-plant-switcher-btn')).toHaveText('Peacock');

  await page.route(plantsUrl, async route => {
    const response = await route.fetch();
    const records = await response.json();
    await route.fulfill({ response, json: records.filter(plant => plant.id === aloe) });
  }, { times: 1 });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const switcher = page.getByRole('button', { name: 'Choose a plant', exact: true });
  await switcher.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('group', { name: 'Switch active plant' }).getByRole('button', { name: /Aloe Vera/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Aloe Vera', exact: true })).toBeFocused();

  await page.route(plantsUrl, route => route.fulfill({ json: [] }), { times: 1 });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const refresh = page.getByRole('button', { name: 'Refresh Garden', exact: true });
  await expect(refresh).toBeVisible();
  await refresh.press('Enter');
  await expect(stage.getByRole('group', { name: 'Note from Aloe Vera' })).toBeVisible();
  assert.deepEqual(errors, []);
  console.log('Home selection, zoom, tab continuity, cloud surfaces, starlit watering, expressions, fallbacks, and care persistence passed.');
} finally {
  await browser.close();
}
