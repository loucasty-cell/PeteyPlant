import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const [url = 'http://127.0.0.1:3000', glbPath, output] = process.argv.slice(2);
assert(glbPath, 'Pass the Lucky Bamboo candidate GLB path and run against Vite dev');
const assetId = basename(glbPath, '.glb');
const clay = assetId === 'lucky-bamboo-clay';
const speciesId = 'Dracaena sanderiana';
const [model, preview, registry] = await Promise.all([
  readFile(glbPath),
  readFile(resolve(dirname(glbPath), `${assetId}-preview.webp`)),
  readFile(new URL('../src/lib/three/speciesExpansion.json', import.meta.url), 'utf8').then(JSON.parse),
]);
assert(!registry.some(entry => entry.speciesId === speciesId), 'Fixture expects an unpublished candidate');
registry.push({
  speciesId, acceptedName: speciesId, commonName: 'Lucky Bamboo',
  assetId, design: clay ? 'Soil-grown cane in a celadon pot' : 'Water-grown cane candidate',
  stageScale: 5.1, fallback: 6,
});

const browser = await chromium.launch({
  channel: process.env.PETEY_BROWSER_CHANNEL,
  executablePath: process.env.PETEY_BROWSER_EXECUTABLE,
  args: ['--enable-unsafe-swiftshader'],
});

const plant = (id, name, species, commonName, status, active_conditions = []) => ({
  id, name, species_id: species, common_name: commonName, drainage: 'yes', status,
  message: 'Use the recorded observation to check this plant.',
  check_prompt: 'Check the plant.', next_check_at: null, watering_guidance: null,
  watering_source: null, history: [], active_conditions,
});

function difference(leftBuffer, rightBuffer, bottom = .68) {
  const left = PNG.sync.read(leftBuffer);
  const right = PNG.sync.read(rightBuffer);
  assert.equal(left.width, right.width);
  assert.equal(left.height, right.height);
  const start = Math.floor(left.height * .17) * left.width * 4;
  const end = Math.ceil(left.height * bottom) * left.width * 4;
  let changed = 0;
  for (let i = start; i < end; i += 4) {
    if ([0, 1, 2].some(n => Math.abs(left.data[i + n] - right.data[i + n]) > 8)) changed++;
  }
  return 4 * changed / (end - start);
}

function expressionPixels(buffer, { left, right, top, bottom }) {
  const { data, width, height } = PNG.sync.read(buffer);
  const middle = width * .5;
  const inkTop = Math.floor(height * (top + .53 * (bottom - top)));
  let leftPink = 0;
  let rightPink = 0;
  let ink = 0;
  let firstPink = width;
  let lastPink = 0;
  for (let y = Math.floor(top * height); y < bottom * height; y++) {
    for (let x = Math.floor(left * width); x < right * width; x++) {
      const index = 4 * (y * width + x);
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      if (r > 100 && r - g >= 28 && b - g >= 7) {
        if (x < middle) leftPink++;
        else rightPink++;
        firstPink = Math.min(firstPink, x);
        lastPink = Math.max(lastPink, x);
      }
      if (y >= inkTop && Math.abs(x - middle) < width * .043 && Math.max(r, g, b) < 102 && r >= g && b >= g) {
        ink++;
      }
    }
  }
  return { leftPink, rightPink, ink, pinkSpan: leftPink + rightPink ? lastPink - firstPink + 1 : 0 };
}

const mobileVessel = { left: .421, right: .582, top: .582, bottom: .644 };
const previewVessel = { left: .447, right: .553, top: .533, bottom: .574 };

function clayPixels(buffer, { left, right, top, bottom, mouthWidth }) {
  const { data, width, height } = PNG.sync.read(buffer);
  const pixels = { leftEye: 0, rightEye: 0, smile: 0, coral: 0, clay: 0 };
  for (let y = Math.floor(top * height); y < bottom * height; y++) {
    for (let x = Math.floor(left * width); x < right * width; x++) {
      const index = 4 * (y * width + x);
      const [r, g, b, a] = data.subarray(index, index + 4);
      if (a < 250) continue;
      const dark = Math.max(r, g, b) < 110 && Math.max(r, g, b) - Math.min(r, g, b) < 38;
      const central = Math.abs(x / width - .5) < mouthWidth;
      if (dark && central && y / height > top + .42 * (bottom - top)) pixels.smile++;
      if (dark && !central) pixels[x < width / 2 ? 'leftEye' : 'rightEye']++;
      if (r > 125 && r - g > 32 && r - b > 35) pixels.coral++;
      if (g - r > 28 && b - r > 21 && g > 96) pixels.clay++;
    }
  }
  return pixels;
}

function assertClayExpression(buffer, box, scale, state) {
  const pixels = clayPixels(buffer, box);
  assert(pixels.leftEye >= 14 * scale && pixels.rightEye >= 14 * scale
    && pixels.smile >= 12 * scale && pixels.coral >= 32 * scale && pixels.clay >= 80 * scale,
    `The clay face or glaze was unreadable in ${state}: ${JSON.stringify(pixels)}`);
  return pixels;
}

function assertMobileExpression(buffer, state) {
  if (clay) return assertClayExpression(buffer, { left: .36, right: .64, top: .609, bottom: .71, mouthWidth: .028 }, 1, state);
  const pixels = expressionPixels(buffer, mobileVessel);
  assert(pixels.leftPink >= 20 && pixels.rightPink >= 20 && pixels.ink >= 16 && pixels.pinkSpan >= 36,
    `The mobile expression lacked visible eyes or smile in ${state}: ${JSON.stringify(pixels)}`);
  return pixels;
}

async function save(name, bytes) {
  if (output) await writeFile(resolve(output, `lucky-bamboo-stage-${name}.png`), bytes);
}

async function fixture(viewport, reducedMotion) {
  const page = await browser.newPage({ viewport, reducedMotion, timezoneId: 'UTC' });
  // The mouth's pixel thresholds refer to clear daylight, independent of the runner's local time.
  await page.clock.setFixedTime(new Date('2026-12-06T12:00:00Z'));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    if (!localStorage.getItem('petey-selected-plant-v1')) {
      localStorage.setItem('petey-selected-plant-v1', 'bamboo');
    }
  });
  const control = { id: 'Epipremnum aureum', name: 'Golden Pothos', advice_status: 'none' };
  await page.route(
    request => request.pathname.endsWith('/src/lib/three/speciesExpansion.json') && request.searchParams.has('import'),
    route => route.fulfill({ contentType: 'application/javascript', body: `export default ${JSON.stringify(registry)};` }),
  );
  await page.route(`**/characters/${assetId}-v1.glb`, route => route.fulfill({ contentType: 'model/gltf-binary', body: model }));
  await page.route(`**/characters/${assetId}-v1-preview.webp`, route => route.fulfill({ contentType: 'image/webp', body: preview }));
  await page.route('**/api/backend-status', route => route.fulfill({ json: { available: true } }));
  await page.route('**/api/v1/garden/species', route => route.fulfill({
    json: [{ id: speciesId, name: 'Lucky Bamboo', advice_status: 'none' }, control],
  }));
  await page.route('**/api/weather?*', route => route.fulfill({ status: 503 }));
  await page.route('**/api/v1/garden/plants', route => route.fulfill({
    json: [
      plant('bamboo', 'Desk Lucky Bamboo', speciesId, 'Lucky Bamboo', 'wait'),
      plant('wilt', 'Window Lucky Bamboo', speciesId, 'Lucky Bamboo', 'check', ['wilting_turgor_loss']),
      plant('wet', 'Counter Lucky Bamboo', speciesId, 'Lucky Bamboo', 'wait', ['standing_water']),
      plant('hold', 'Shelf Lucky Bamboo', speciesId, 'Lucky Bamboo', 'wait', ['standing_water', 'wilting_turgor_loss']),
      plant('pothos', 'Shelf Pothos', control.id, control.name, 'wait'),
    ],
  }));
  await page.goto(url);
  return { page, canvas: page.locator(`canvas[data-stage-model="${assetId}"]`), errors };
}

async function switchPlant(page, name) {
  await page.getByRole('heading', { level: 1 }).getByRole('button').click();
  await page.getByRole('group', { name: 'Switch active plant' }).getByRole('button', { name }).click();
  await page.getByRole('heading', { level: 1, name }).waitFor();
}

try {
  if (output) await mkdir(output, { recursive: true });
  const { page, canvas, errors } = await fixture({ width: 375, height: 812 }, 'reduce');
  await canvas.waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await page.locator('.companion-stage canvas').count(), 1);
  const rest = await canvas.screenshot();
  await save('rest-375', rest);
  assert.deepEqual(await canvas.screenshot(), rest, 'Reduced motion should keep the idle pose still');
  const restExpression = assertMobileExpression(rest, 'reduced motion');
  if (clay) {
    const { data, width, height } = PNG.sync.read(rest);
    let soil = 0;
    for (let y = Math.round(height * .569); y < height * .584; y++) {
      for (let x = Math.round(width * .43); x < width * .57; x++) {
        const offset = 4 * (y * width + x);
        const [r, g, b] = data.subarray(offset, offset + 3);
        if (r > 45 && r < 170 && r - g > 19 && g - b > 10) soil++;
      }
    }
    assert(soil >= 40, `Potting mix was hidden behind the rim (${soil} sampled soil pixels)`);
  }

  await switchPlant(page, /Window Lucky Bamboo/);
  await page.getByRole('heading', { name: 'Check the soil', exact: true }).waitFor();
  const wilt = await canvas.screenshot();
  await save('wilt-375', wilt);
  const wiltDifference = difference(rest, wilt);
  assert(wiltDifference > .025, `Garden wilt pose did not reshape the canopy (${wiltDifference})`);
  assert.deepEqual(await canvas.screenshot(), wilt, 'Reduced motion should keep the wilt pose still');
  const wiltExpression = assertMobileExpression(wilt, 'wilt');

  await switchPlant(page, /Counter Lucky Bamboo/);
  await page.getByRole('heading', { name: 'Hold off on watering', exact: true }).waitFor();
  const wet = await canvas.screenshot();
  await switchPlant(page, /Shelf Lucky Bamboo/);
  await page.getByRole('heading', { name: 'Hold off on watering', exact: true }).waitFor();
  const hold = await canvas.screenshot();
  await save('hold-375', hold);
  assert(difference(wet, hold) < .005, 'The wet-hold pose must match whether or not wilt is reported');
  assert(difference(wilt, hold, .52) > .025, 'The wet hold must visibly differ from the wilt-only canopy');
  assertMobileExpression(hold, 'standing-water hold');

  await switchPlant(page, /Shelf Pothos/);
  await canvas.waitFor({ state: 'detached' });
  await page.locator('canvas[data-stage-model="pothos"]').waitFor();
  await switchPlant(page, /Desk Lucky Bamboo/);
  await canvas.waitFor();
  await page.reload();
  await page.getByRole('heading', { level: 1, name: /Desk Lucky Bamboo/ }).waitFor();
  await canvas.waitFor();

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  let previous = await canvas.screenshot();
  let motion = 0;
  for (let frames = 0; frames < 8 && motion < .005; frames++) {
    const current = await canvas.screenshot();
    motion = Math.max(motion, difference(previous, current));
    previous = current;
  }
  await save('motion-375', previous);
  assert(motion >= .005, `Garden did not show canopy motion (${motion})`);
  const activeExpression = assertMobileExpression(previous, 'ordinary motion');

  await switchPlant(page, /Window Lucky Bamboo/);
  const nav = page.getByRole('navigation', { name: 'Primary mobile navigation' });
  await nav.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('button', { name: 'Companion stage: 3D interactive mode' }).click();
  await nav.getByRole('button', { name: 'Home', exact: true }).click();
  const fallback = page.getByRole('img', { name: 'Lucky Bamboo — Wilting — check soil first', exact: true });
  await fallback.waitFor();
  assert(await fallback.locator('img').evaluate(async (img, id) => {
    await img.decode();
    const sample = document.createElement('canvas');
    sample.width = img.naturalWidth;
    sample.height = img.naturalHeight;
    const ctx = sample.getContext('2d');
    ctx.drawImage(img, 0, 0);
    return img.src.endsWith(`/${id}-v1-preview.webp`) && ctx.getImageData(0, 0, 1, 1).data[3] === 0;
  }, assetId), '2D mode did not decode the authored transparent Lucky Bamboo preview');
  assert.equal(await page.locator('.companion-stage canvas').count(), 0);
  const fallbackImage = await fallback.screenshot();
  await save('preview-375', fallbackImage);
  const previewExpression = clay
    ? assertClayExpression(fallbackImage, { left: .419, right: .581, top: .543, bottom: .607, mouthWidth: .015 }, .45, '2D preview')
    : expressionPixels(fallbackImage, previewVessel);
  if (!clay) {
    assert(previewExpression.leftPink >= 3 && previewExpression.rightPink >= 3 && previewExpression.pinkSpan >= 16,
      `The transparent preview lacked two visible eyes: ${JSON.stringify(previewExpression)}`);
  }
  assert.deepEqual(errors, []);
  await page.close();

  const desktop = await fixture({ width: 1280, height: 900 }, 'no-preference');
  await desktop.canvas.waitFor();
  assert.equal(await desktop.page.locator('.companion-stage canvas').count(), 1);
  await save('desktop', await desktop.canvas.screenshot());
  assert.deepEqual(desktop.errors, []);
  console.log(`Lucky Bamboo rendered at 375 px and on desktop. Saved identity persisted across reload. Wilt changed ${(wiltDifference * 100).toFixed(1)}% and motion changed ${(motion * 100).toFixed(1)}% of pixels in the sampled stage region. The authored preview also decoded.`);
  console.log(JSON.stringify({ restExpression, wiltExpression, activeExpression, previewExpression }));
} finally {
  await browser.close();
}
