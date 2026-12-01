import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const [url = 'http://127.0.0.1:3000', glbPath, output] = process.argv.slice(2);
assert(glbPath, 'Pass the candidate Fittonia GLB path and run against Vite dev');
const model = await readFile(glbPath);
const preview = await readFile(resolve(dirname(glbPath), 'fittonia-pilot-preview.webp'));
const registry = JSON.parse(await readFile(new URL('../src/lib/three/speciesExpansion.json', import.meta.url), 'utf8'));
const species = 'Fittonia albivenis';
registry.push({
  speciesId: species, acceptedName: species, commonName: 'Nerve Plant',
  assetId: 'fittonia-pilot', design: 'Verification candidate', stageScale: 11, fallback: 6,
});

const browser = await chromium.launch({
  channel: process.env.PETEY_BROWSER_CHANNEL,
  executablePath: process.env.PETEY_BROWSER_EXECUTABLE,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const viewport = { width: 375, height: 812 };
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('petey-selected-plant-v1', 'candidate'));
  // Use the unpublished assets and a disposable Garden response with the real app UI.
  await page.route(
    requestUrl => requestUrl.pathname.endsWith('/src/lib/three/speciesExpansion.json') && requestUrl.searchParams.has('import'),
    route => route.fulfill({ contentType: 'application/javascript', body: `export default ${JSON.stringify(registry)};` }),
  );
  await page.route('**/characters/fittonia-pilot-v1.glb', route => route.fulfill({
    contentType: 'model/gltf-binary', body: model,
  }));
  await page.route('**/characters/fittonia-pilot-v1-preview.webp', route => route.fulfill({
    contentType: 'image/webp', body: preview,
  }));
  await page.route('**/api/backend-status', route => route.fulfill({ json: { available: true } }));
  await page.route('**/api/v1/garden/species', route => route.fulfill({
    json: [{ id: species, name: 'Nerve Plant', advice_status: 'none' }],
  }));
  await page.route('**/api/weather?*', route => route.fulfill({ status: 503 }));
  const plant = (id, name, status, active_conditions) => ({
    id, name, species_id: species, common_name: 'Nerve Plant',
    drainage: 'yes', status, message: 'Check the potting mix.',
    check_prompt: 'Check below the surface.', next_check_at: null, watering_guidance: null,
    watering_source: null, history: [], active_conditions,
  });
  await page.route('**/api/v1/garden/plants', route => route.fulfill({
    json: [
      plant('candidate', 'Desk Fittonia', 'wait', ['standing_water']),
      plant('wilting', 'Window Fittonia', 'check', ['wilting_turgor_loss']),
      plant('hold', 'Shelf Fittonia', 'wait', ['standing_water', 'wilting_turgor_loss']),
    ],
  }));

  const canvas = page.locator('canvas[data-stage-model="fittonia-pilot"]');
  const plantName = page.getByRole('heading', { level: 1 });
  const switcher = page.getByRole('group', { name: 'Switch active plant' });

  async function selectPlant(name, headline) {
    await plantName.getByRole('button').click();
    await switcher.getByRole('button', { name: new RegExp(name) }).click();
    await page.getByRole('heading', { name: headline, exact: true }).waitFor();
  }

  async function captureStill(name) {
    const first = await canvas.screenshot();
    assert.deepEqual(await canvas.screenshot(), first, 'Reduced motion should keep the candidate pose still');
    if (output) await writeFile(resolve(output, `${name}.png`), first);
    return PNG.sync.read(first);
  }

  function pixelDifference(left, right) {
    assert.equal(left.width, right.width);
    assert.equal(left.height, right.height);
    // Measure the center of the stage, clear of the companion speech bubble.
    const firstRow = Math.floor(left.height * 0.25);
    const lastRow = Math.ceil(left.height * 0.8);
    const stride = left.width * 4;
    let changed = 0;
    for (let offset = firstRow * stride; offset < lastRow * stride; offset += 4) {
      if ([0, 1, 2].some(channel => Math.abs(left.data[offset + channel] - right.data[offset + channel]) > 8)) changed++;
    }
    return changed / (left.width * (lastRow - firstRow));
  }

  async function captureSettledMotion(name, reference, tolerance) {
    let shot;
    let difference;
    for (let frame = 0; frame < 18; frame++) {
      shot = await canvas.screenshot();
      difference = pixelDifference(PNG.sync.read(shot), reference);
      if (difference < tolerance) break;
    }
    assert(difference < tolerance, `Animated pose did not settle near its static counterpart (${difference.toFixed(4)})`);
    if (output) await writeFile(resolve(output, `${name}.png`), shot);
  }

  if (output) await mkdir(output, { recursive: true });
  await page.goto(url);
  await page.getByRole('heading', { name: 'Hold off on watering', exact: true }).waitFor();
  await canvas.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const hold = await captureStill('fittonia-stage-hold');
  await selectPlant('Window Fittonia', 'Check the soil');
  const wilt = await captureStill('fittonia-stage-wilt');
  await selectPlant('Shelf Fittonia', 'Hold off on watering');
  const recovered = await captureStill('fittonia-stage-hold-again');
  const change = pixelDifference(hold, wilt);
  assert(change > 0.12, `Wilt should visibly reshape the same authored plant (changed ${change.toFixed(4)})`);
  assert(pixelDifference(hold, recovered) < 0.005, 'Standing water should restore the same unstressed shape even with wilt reported');
  assert.equal(await page.locator('.companion-stage canvas').count(), 1);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await selectPlant('Window Fittonia', 'Check the soil');
  await captureSettledMotion('fittonia-stage-wilt-motion', wilt, change * 0.45);
  await selectPlant('Shelf Fittonia', 'Hold off on watering');
  await captureSettledMotion('fittonia-stage-hold-motion', hold, change * 0.45);
  await selectPlant('Window Fittonia', 'Check the soil');

  const nav = page.getByRole('navigation', { name: 'Primary mobile navigation' });
  await nav.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('button', { name: 'Companion stage: 3D interactive mode' }).click();
  await nav.getByRole('button', { name: 'Home', exact: true }).click();
  const fallback = page.getByRole('img', { name: 'Nerve Plant — Wilting — check soil first', exact: true });
  await fallback.waitFor();
  assert(await fallback.locator('img').evaluate(async image => {
    await image.decode();
    return image.naturalWidth > 0;
  }), '2D companion mode should decode the authored preview');
  assert.equal(await page.locator('.companion-stage canvas').count(), 0);
  if (output) await fallback.screenshot({ path: resolve(output, 'fittonia-stage-preview.png') });

  assert.deepEqual(errors, []);
  console.log(`Fittonia rendered in Garden at 375 px with motion, reduced motion and 2D preview. Wilt changed ${(change * 100).toFixed(1)}% of pixels in the center of the stage, and a standing-water hold restored the unstressed shape.`);
} finally {
  await browser.close();
}
