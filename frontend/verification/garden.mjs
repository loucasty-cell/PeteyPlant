import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { SPECIES_ASSET_MANIFEST } from '../src/lib/three/speciesAssetRegistry.ts';

const url = process.argv[2] ?? process.env.PETEY_TEST_URL ?? 'http://localhost:3000';
const shots = process.argv[3] ?? process.env.PETEY_SCREENSHOTS;
const plantsPath = /\/api\/v1\/garden\/plants$/;
const browser = await chromium.launch({
  channel: process.env.PETEY_BROWSER_CHANNEL,
  executablePath: process.argv[4] ?? process.env.PETEY_BROWSER_EXECUTABLE,
});
const errors = [];

async function openMothOrchidGroup(page) {
  const picker = page.getByRole('region', { name: 'Choose your plant species' });
  const summary = picker.locator('summary').and(picker.getByText('Other Moth Orchid species', { exact: true }));
  const focusedSummary = summary.and(page.locator(':focus'));
  const alternate = picker.getByRole('button', { name: 'Moth Orchid Phalaenopsis aphrodite', exact: true });
  await summary.waitFor({ timeout: 10000 });
  assert.equal(await alternate.count(), 0, 'The alternate orchid should be hidden before opening the group');

  const tabStops = await picker.locator('button, input, summary').count();
  for (let step = 0; step < tabStops && !(await focusedSummary.count()); step++) {
    await page.keyboard.press('Tab');
  }
  assert.equal(await focusedSummary.count(), 1, 'Tab must reach the Moth Orchid disclosure');
  await page.keyboard.press('Enter');
  await alternate.waitFor({ timeout: 10000 });
  return alternate;
}

try {
  const weatherPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    const lookup = /\/api\/weather\?lat=/;
    const startupLookup = /\/api\/weather\?lat=37\.7694/;
    await weatherPage.route(lookup, (route) => {
      if (startupLookup.test(route.request().url())) return;
      const city = new URL(route.request().url()).searchParams.get('lat');
      return city === '51.5072'
        ? route.fulfill({ json: { weatherCondition: { type: 'CLEAR' }, isDaytime: true, temperature: { degrees: 18 } } })
        : route.fulfill({ status: 503, json: { error: 'Weather fixture unavailable' } });
    });
    const startup = weatherPage.waitForRequest(startupLookup);
    await weatherPage.goto(url);
    await startup;
    const weatherTrigger = weatherPage.getByRole('button', { name: 'Outdoor weather atmosphere settings' });
    await weatherTrigger.click();
    const atmosphere = weatherPage.getByRole('dialog', { name: 'Outdoor weather atmosphere' });
    const sanFrancisco = atmosphere.getByRole('button', { name: 'San Francisco', exact: true });
    const london = atmosphere.getByRole('button', { name: 'London', exact: true });
    const tokyo = atmosphere.getByRole('button', { name: 'Tokyo', exact: true });
    assert.equal(await sanFrancisco.getAttribute('aria-pressed'), 'false');
    const cancelled = weatherPage.waitForEvent('requestfailed', (request) => startupLookup.test(request.url()));
    await atmosphere.getByRole('button', { name: 'Next biome' }).click();
    await cancelled;
    await atmosphere.getByRole('button', { name: 'Live GPS', exact: true }).waitFor();
    assert.equal((await weatherTrigger.innerText()).trim(), 'Preview');
    assert.equal(await atmosphere.locator('.weather-theme-card[aria-pressed="true"]').count(), 1);
    await london.click();
    await atmosphere.getByText(/^London · /).waitFor();
    assert.match(await weatherTrigger.innerText(), /18°C/);
    assert.equal(await london.getAttribute('aria-pressed'), 'true');
    await tokyo.click();
    await atmosphere.getByRole('alert').getByText(/Live weather for Tokyo is unavailable/).waitFor();
    assert.equal(await tokyo.getAttribute('aria-pressed'), 'false');
    assert.equal(await london.getAttribute('aria-pressed'), 'true');
    assert(await atmosphere.getByText(/^London · /).isVisible());
    await tokyo.focus();
    await weatherPage.keyboard.press('Escape');
    await atmosphere.waitFor({ state: 'hidden' });
    assert.equal(await weatherTrigger.evaluate((button) => button === document.activeElement), true);
  } finally {
    await weatherPage.close();
  }

  const orchidPage = await browser.newPage({ viewport: { width: 375, height: 812 } });
  try {
    await orchidPage.goto(url);
    await orchidPage.getByRole('button', { name: 'Add your plant', exact: true }).click();
    assert.equal(await orchidPage.getByRole('textbox', { name: 'Search species' }).inputValue(), '');
    await orchidPage.getByRole('button', { name: 'Moth Orchid Phalaenopsis amabilis', exact: true }).waitFor();
    const alternate = await openMothOrchidGroup(orchidPage);
    await orchidPage.keyboard.press('Tab');
    assert.equal(await alternate.and(orchidPage.locator(':focus')).count(), 1, 'Tab must reach the revealed orchid');
    await orchidPage.keyboard.press('Enter');
    await orchidPage.getByLabel('Plant nickname').fill('Desk Orchid');
    const orchidSave = orchidPage.waitForResponse((response) =>
      response.request().method() === 'POST' && plantsPath.test(response.url()) && response.ok());
    await orchidPage.getByRole('button', { name: 'Save plant' }).click();
    await orchidPage.getByLabel('Plant nickname').waitFor({ state: 'hidden' });
    const orchid = await (await orchidSave).json();
    await orchidPage.reload();
    await orchidPage.getByRole('navigation', { name: 'Primary mobile navigation' })
      .getByRole('button', { name: 'My Garden', exact: true }).click();
    await orchidPage.getByRole('button', { name: 'Profile', exact: true }).click();
    await orchidPage.getByText('Phalaenopsis aphrodite · Moth Orchid', { exact: true }).waitFor();

    const profileLink = new URL(url);
    profileLink.search = new URLSearchParams({ plant: orchid.id, action: 'profile' });
    await orchidPage.goto(profileLink.href);
    await orchidPage.getByRole('heading', { name: 'Desk Orchid', exact: true }).waitFor();

    profileLink.searchParams.set('plant', '00000000-0000-4000-8000-000000000001');
    await orchidPage.goto(profileLink.href);
    const main = orchidPage.getByRole('main');
    await main.getByRole('heading', { name: 'Plant link unavailable' }).waitFor({ timeout: 10000 });
    assert.equal(await main.getByRole('heading', { name: 'Desk Orchid', exact: true }).count(), 0);
    assert.equal(await main.getByRole('button', { name: 'Open soil checkup' }).count(), 0);
    assert.equal(await orchidPage.evaluate(() => localStorage.getItem('petey-selected-plant-v1')), orchid.id);
    await main.getByRole('button', { name: 'Open My Garden' }).click();
    await main.getByRole('listitem', { name: 'Desk Orchid', exact: true }).waitFor();
  } finally {
    await orchidPage.close();
  }

  const gardenContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await gardenContext.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url);
  const firstPlant = page.getByRole('button', { name: 'Add your plant', exact: true });
  await firstPlant.waitFor();
  if (shots) {
    await page.locator('canvas[data-stage-model="monstera"]').waitFor();
    await page.screenshot({ path: resolve(shots, 'petey-garden-desktop.png'), fullPage: true });
  }

  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Home overflows at ${width}px`);
  }

  await page.setViewportSize({ width: 375, height: 812 });
  const navigation = page.getByRole('navigation', { name: 'Primary mobile navigation' });
  const profileButton = page.getByRole('button', { name: 'Profile', exact: true });
  const nickname = page.getByLabel('Plant nickname');
  await firstPlant.click();
  const speciesSearch = page.getByRole('textbox', { name: 'Search species' });
  assert.equal(await page.getByRole('button', { name: /Venus Flytrap Dionaea/ }).count(), 0);
  await speciesSearch.fill('Venus Flytrap');
  const flytrap = page.getByRole('button', { name: 'Venus Flytrap Dionaea muscipula', exact: true });
  await flytrap.waitFor();
  assert.match(await flytrap.getAttribute('aria-describedby'), /advice-/);
  await page.getByText('Outdoor or specialist setup', { exact: true }).waitFor();
  await flytrap.click();
  await page.getByText('Outdoor or specialist setup', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Choose species', exact: true }).click();
  await speciesSearch.fill('Vanda coerulea');
  await page.getByRole('button', { name: 'Blue Vanda Orchid Vanda coerulea', exact: true }).waitFor();
  await page.getByText('Bright window or sheltered balcony', { exact: true }).waitFor();
  await speciesSearch.fill('Majesty Palm');
  await page.getByText('No species in the catalog match “Majesty Palm”.', { exact: true }).waitFor();
  await speciesSearch.fill('Moth Orchid');
  await page.getByRole('button', { name: 'Moth Orchid Phalaenopsis amabilis', exact: true }).waitFor();
  const secondOrchid = page.getByRole('button', { name: 'Moth Orchid Phalaenopsis aphrodite', exact: true });
  await openMothOrchidGroup(page);
  await speciesSearch.fill('aphrodite');
  await secondOrchid.waitFor();
  await page.getByRole('button', { name: 'Moth Orchid Phalaenopsis amabilis', exact: true }).waitFor({ state: 'hidden' });
  await speciesSearch.fill('Jewel Orchid');
  await page.getByRole('button', { name: 'Jewel Orchid Macodes petola', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Jewel Orchid Ludisia discolor', exact: true }).waitFor();
  await speciesSearch.fill('Peperomia argyreia');
  await page.getByRole('button', { name: 'Watermelon Peperomia Peperomia argyraea', exact: true }).waitFor();
  await speciesSearch.fill('Ceriman');
  await page.getByRole('button', { name: 'Monstera Monstera deliciosa', exact: true }).waitFor();
  await speciesSearch.fill('Monstera deliciosa');
  await page.getByRole('button', { name: 'Monstera Monstera deliciosa', exact: true }).click();
  await nickname.fill('Window Monstera');
  await page.getByRole('radio', { name: 'Yes', exact: true }).check();
  await page.reload();
  await firstPlant.click();
  assert.equal(await nickname.inputValue(), 'Window Monstera');
  assert(await page.getByRole('radio', { name: 'Yes', exact: true }).isChecked());
  await page.getByRole('button', { name: 'Save plant' }).click();
  await nickname.waitFor({ state: 'hidden' });

  await navigation.getByRole('button', { name: 'My Garden', exact: true }).click();
  await profileButton.click();
  await page.locator('.profile-hero-left img[src*="monstera"]').waitFor();
  await page.getByRole('button', { name: 'Edit species & pot', exact: true }).click();
  await page.getByRole('spinbutton', { name: /Inner pot capacity/ }).fill('1.5');
  await page.getByRole('textbox', { name: 'Potting mix (optional)' }).fill('Bark and coir');
  await page.getByRole('button', { name: 'Save details', exact: true }).click();
  const potContext = page.getByRole('region', { name: 'Pot, substrate & environment' });
  await potContext.getByText(/^1[.,]5\s*[lL]$/).waitFor();
  await potContext.getByText('Bark and coir', { exact: true }).waitFor();
  await page.reload();
  await navigation.getByRole('button', { name: 'My Garden', exact: true }).click();
  await profileButton.click();
  await potContext.getByText(/^1[.,]5\s*[lL]$/).waitFor();
  await potContext.getByText('Bark and coir', { exact: true }).waitFor();
  const checkupButton = page.getByRole('button', { name: 'Update observations', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Window Monstera' });
  const nextStep = dialog.getByRole('button', { name: 'See next step' });
  const saveObservation = dialog.getByRole('button', { name: 'Save observation' });
  const history = page.getByRole('region', { name: 'Care & observation history' });
  const loggedWatering = history.getByText('Owner logged watering', { exact: true });
  await checkupButton.click();
  await dialog.getByRole('radio', { name: 'Wet or soggy' }).check();
  await nextStep.click();
  await dialog.getByRole('heading', { name: 'Hold off on watering' }).waitFor();
  await dialog.getByRole('button', { name: 'Answer follow-up' }).click();
  await dialog.getByRole('radio', { name: 'Yes', exact: true }).check();
  await nextStep.click();
  await dialog.getByRole('heading', { name: 'Hold off on watering' }).waitFor();
  const confirmRoute = '**/api/v1/garden/plants/*/assessments/*/confirm';
  await page.route(confirmRoute, (route) => route.abort(), { times: 1 });
  await saveObservation.click();
  await dialog.getByRole('alert').waitFor();
  assert.equal(await dialog.getByText('Observation saved.', { exact: true }).count(), 0);
  await saveObservation.click();
  await dialog.getByText('Observation saved.', { exact: true }).waitFor();
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();

  await page.reload();
  await navigation.getByRole('button', { name: 'My Garden', exact: true }).click();
  await profileButton.click();
  await history.getByText('Reported wet potting mix', { exact: true }).waitFor();
  const calendarLink = page.getByRole('link', { name: 'Download soil check (.ics)', exact: true });
  const downloaded = page.waitForEvent('download');
  await calendarLink.click();
  const calendarFile = await downloaded;
  assert.equal(calendarFile.suggestedFilename(), 'petey-soil-check.ics');
  const calendar = (await readFile(await calendarFile.path(), 'utf8')).replace(/\r\n[ \t]/g, '');
  assert.match(calendar, /DTSTART;VALUE=DATE:\d{8}\r\n/);
  assert.match(calendar, /SUMMARY:Check the soil for Window Monstera\r\n/);
  assert.equal(await history.getByRole('listitem').count(), 1);
  assert.equal(await loggedWatering.count(), 0);
  assert.equal(await page.getByRole('button', { name: 'Begin watering', exact: true }).count(), 0);

  const conditions = page.getByRole('region', { name: 'Active assessed conditions' });
  await conditions.getByText('Standing water reported', { exact: true }).waitFor();
  await conditions.getByText('Wet potting mix reported', { exact: true }).waitFor();
  await conditions.getByText('Owner reported', { exact: true }).waitFor();
  await navigation.getByRole('button', { name: 'Home', exact: true }).click();
  await page.getByRole('button', { name: /Window Monstera says: You spotted water collecting/ }).waitFor();
  const holdHeading = page.getByRole('heading', { name: 'Hold off on watering', exact: true });
  await holdHeading.waitFor();
  assert(await holdHeading.evaluate(heading => parseFloat(getComputedStyle(heading).fontSize) >= 18));
  assert.equal(await page.getByRole('button', { name: 'Begin watering', exact: true }).count(), 0);
  const holdPage = await browser.newPage({
    viewport: { width: 375, height: 812 },
    storageState: await page.context().storageState(),
    reducedMotion: 'reduce',
  });
  let latestPlantsRead;
  holdPage.on('response', async (response) => {
    if (response.request().method() !== 'GET' || !plantsPath.test(response.url())) return;
    const read = { httpStatus: response.status() };
    latestPlantsRead = read;
    const plants = await response.json().catch(() => null);
    const fixture = Array.isArray(plants) && plants.find(({ name }) => name === 'Window Monstera');
    if (fixture) {
      read.plantId = fixture.id;
      read.decision = fixture.status;
      read.expiresAt = fixture.watering_advice_expires_at;
      read.nextCheckAt = fixture.next_check_at;
    }
  });
  holdPage.on('requestfailed', (request) => {
    if (request.method() === 'GET' && plantsPath.test(request.url())) {
      latestPlantsRead = { failure: request.failure()?.errorText };
    }
  });
  try {
    await holdPage.clock.install();
    await holdPage.goto(url);
    const holdLabel = holdPage.getByText('Hold off on watering', { exact: true });
    await holdLabel.waitFor();
    await holdPage.clock.fastForward(25 * 60 * 60 * 1000);
    await holdLabel.waitFor({ state: 'hidden' });
    await holdPage.getByRole('button', { name: 'Open soil checkup', exact: true }).waitFor();
    assert.equal(await holdPage.getByRole('button', { name: 'Begin watering', exact: true }).count(), 0);
  } catch (error) {
    const browserState = await holdPage.locator('html').evaluate(() => {
      const headline = document.querySelector('.lv-status-pill-label');
      return {
        clock: new Date().toISOString(),
        careHeadline: headline?.textContent ?? null,
        careHeadlineVisible: Boolean(headline?.getClientRects().length),
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      };
    }, null, { timeout: 1000 }).catch(() => null);
    const diagnostics = { wallClock: new Date().toISOString(), browserState, latestPlantsRead: latestPlantsRead ?? null };
    throw new Error(`Wet-soil hold check failed. ${JSON.stringify(diagnostics)}`, { cause: error });
  } finally {
    await holdPage.close();
  }
  await navigation.getByRole('button', { name: 'My Garden', exact: true }).click();
  await profileButton.click();

  await checkupButton.click();
  await dialog.getByRole('radio', { name: 'Dry', exact: true }).check();
  await nextStep.click();
  await dialog.getByRole('heading', { name: 'Hold off on watering' }).waitFor();
  await dialog.getByRole('button', { name: 'Answer follow-up' }).click();
  await dialog.getByRole('radio', { name: 'I looked and saw none' }).check();
  await nextStep.click();
  await dialog.getByRole('heading', { name: 'Check below the surface' }).waitFor();
  await dialog.getByRole('button', { name: 'Answer follow-up' }).click();
  await dialog.getByRole('radio', { name: 'At the surface only' }).check();
  await nextStep.click();
  await dialog.getByRole('heading', { name: 'Check below the surface' }).waitFor();
  assert.equal(await dialog.getByRole('heading', { name: 'The mix is ready for watering' }).count(), 0);
  assert.equal(await history.locator('li').count(), 1);

  await dialog.getByRole('button', { name: 'Answer follow-up' }).click();
  await dialog.getByRole('radio', { name: 'At the depth described above' }).check();
  await nextStep.click();
  await dialog.getByRole('heading', { name: 'The mix is ready for watering' }).waitFor();
  await saveObservation.click();
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();

  const expiryPage = await browser.newPage({
    viewport: { width: 375, height: 812 },
    storageState: await page.context().storageState(),
    reducedMotion: 'reduce',
  });
  try {
    await expiryPage.clock.install();
    await expiryPage.goto(url);
    await expiryPage.getByRole('navigation', { name: 'Primary mobile navigation' })
      .getByRole('button', { name: 'My Garden', exact: true }).click();
    await expiryPage.getByRole('button', { name: 'Profile', exact: true }).click();
    const begin = expiryPage.getByRole('button', { name: 'Begin watering', exact: true });
    await begin.waitFor();
    await expiryPage.clock.fastForward(25 * 60 * 60 * 1000);
    await begin.waitFor({ state: 'hidden' });
    await expiryPage.getByRole('button', { name: 'Open soil checkup', exact: true }).waitFor();
  } finally {
    await expiryPage.close();
  }

  await navigation.getByRole('button', { name: 'Home', exact: true }).click();
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  const cart = page.getByRole('button', { name: /queued in Hydration Cart/ });
  await cart.waitFor();
  const cartStorageKey = 'petey-hydration-cart-v1';
  const savedCart = await page.evaluate((key) => sessionStorage.getItem(key), cartStorageKey);
  assert.equal(JSON.parse(savedCart).length, 1);
  const releasePlants = Promise.withResolvers();
  await page.route(plantsPath, async (route) => {
    await releasePlants.promise;
    await route.continue();
  }, { times: 1 });
  try {
    const loadingPlants = page.waitForRequest(plantsPath);
    await page.reload();
    await loadingPlants;
    await navigation.waitFor();
    assert.equal(await page.evaluate((key) => sessionStorage.getItem(key), cartStorageKey), savedCart);
  } finally {
    releasePlants.resolve();
  }
  await cart.waitFor();
  await navigation.getByRole('button', { name: 'My Garden', exact: true }).click();
  await profileButton.click();

  // Headless Chromium keeps background pages visible. Emit the mobile tab
  // lifecycle explicitly while both pages use the real Garden API and owner.
  const revisit = await gardenContext.newPage();
  await revisit.setViewportSize({ width: 375, height: 812 });
  await revisit.goto(url);
  await revisit.getByRole('navigation', { name: 'Primary mobile navigation' })
    .getByRole('button', { name: 'My Garden', exact: true }).click();
  await revisit.getByRole('button', { name: 'Profile', exact: true }).click();
  const cachedWatering = revisit.getByRole('button', { name: 'Begin watering', exact: true });
  await cachedWatering.waitFor();
  await revisit.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  const carePath = /\/api\/v1\/garden\/plants\/[^/]+\/care$/;
  let committedCare;
  let committedStatus;
  await page.route(carePath, async (route) => {
    committedCare = route.request().postDataJSON();
    committedStatus = (await route.fetch()).status();
    await route.abort();
  }, { times: 1 });
  await page.getByRole('button', { name: 'Begin watering', exact: true }).click();
  const confirmWatered = page.getByRole('button', { name: 'Confirm watered', exact: true });
  await confirmWatered.click();
  await page.getByRole('alert').waitFor();
  assert.equal(committedStatus, 200);
  assert.equal(committedCare.kind, 'watered');
  const [retry] = await Promise.all([
    page.waitForRequest((request) => request.method() === 'POST' && carePath.test(request.url())),
    confirmWatered.click(),
  ]);
  assert.deepEqual(retry.postDataJSON(), committedCare);
  await loggedWatering.waitFor();
  await calendarLink.waitFor();
  // Here the second tab still has a ready decision. During a failed refresh it
  // must withhold that action and only offer an estimate after reconciling.
  await revisit.route(plantsPath, (route) => route.abort(), { times: 1 });
  await revisit.evaluate(() => {
    delete document.visibilityState;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const refresh = revisit.getByRole('button', { name: 'Refresh garden', exact: true });
  await refresh.waitFor();
  assert.equal(await cachedWatering.count(), 0, 'Failed refresh must withhold the cached watering action');
  const revisitCalendar = revisit.getByRole('link', { name: 'Download soil check (.ics)', exact: true });
  assert.equal(await revisitCalendar.count(), 0, 'Failed refresh must withhold calendar export');
  await refresh.click();
  await revisit.getByRole('region', { name: 'Care & observation history' })
    .getByText('Owner logged watering', { exact: true }).waitFor({ timeout: 10000 });
  assert.equal(await cachedWatering.count(), 0, 'Returning to the plant must clear the earlier watering action');
  await revisitCalendar.waitFor();
  await revisit.close();
  await page.reload();
  await navigation.getByRole('button', { name: 'My Garden', exact: true }).click();
  await profileButton.click();
  await loggedWatering.waitFor();
  assert.equal(await loggedWatering.count(), 1);
  assert.equal(await history.getByRole('listitem').count(), 3);

  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (shots) await page.screenshot({ path: resolve(shots, 'petey-care-mobile.png'), fullPage: true });

  const gardenNav = navigation.getByRole('button', { name: 'My Garden', exact: true });
  const palmNames = [
    'Living room areca beside the windows — facing the door',
    'Living room areca beside the windows — facing the sofa',
  ];
  for (const [index, name] of palmNames.entries()) {
    await gardenNav.click();
    await page.getByRole('button', { name: 'Add plant', exact: true }).click();
    await page.getByRole('textbox', { name: 'Search species' }).fill('Areca Palm');
    await page.getByRole('button', { name: 'Areca Palm Dypsis lutescens', exact: true }).click();
    await nickname.fill(name);
    await page.getByRole('radio', { name: index === 0 ? 'Yes' : 'No', exact: true }).check();
    await page.getByRole('button', { name: 'Save plant' }).click();
    await nickname.waitFor({ state: 'hidden' });
  }
  await gardenNav.click();
  const search = page.getByRole('textbox', { name: 'Search your plants' });
  await search.fill('living room areca');
  const bothPalms = page.getByRole('listitem', { name: /^Living room areca/ });
  assert.equal(await bothPalms.count(), 2);
  await page.setViewportSize({ width: 320, height: 812 });
  const firstPalm = page.getByRole('listitem', { name: palmNames[0], exact: true });
  const secondPalm = page.getByRole('listitem', { name: palmNames[1], exact: true });
  for (const row of [firstPalm, secondPalm]) {
    const heading = row.getByRole('heading');
    assert(await heading.evaluate(node => node.scrollWidth <= node.clientWidth));
    assert(await heading.evaluate(node => parseFloat(getComputedStyle(node).fontSize) >= 18));
  }
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Long nicknames overflow My Garden');
  await page.getByRole('button', { name: 'Grid view' }).click();
  const cards = page.getByRole('article', { name: /^Living room areca/ });
  assert.equal(await cards.count(), 2);
  for (const card of await cards.all()) {
    assert(await card.getByRole('heading').evaluate(node => node.scrollWidth <= node.clientWidth));
  }
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Long nicknames overflow Garden grid');
  await page.getByRole('button', { name: 'List view' }).click();
  await page.setViewportSize({ width: 375, height: 812 });
  await secondPalm.getByRole('button', { name: 'Profile' }).click();
  await page.getByRole('heading', { name: palmNames[1], exact: true }).waitFor();
  await page.locator('.profile-hero-left img[src*="areca-palm"]').waitFor();
  await potContext.getByText('No drainage holes (extra caution)', { exact: true }).waitFor();

  await potContext.getByRole('button', { name: 'Edit species & pot' }).click();
  await potContext.getByLabel('Potting mix (optional)').fill('Coir and bark');
  const resumeRead = Promise.withResolvers();
  await page.route(plantsPath, async (route) => {
    await resumeRead.promise;
    await route.continue();
  }, { times: 1 });
  try {
    const pendingRead = page.waitForRequest(plantsPath, { timeout: 10000 });
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    const request = await pendingRead;
    const localSave = page.waitForResponse((response) => response.request().method() === 'PATCH' && response.ok());
    await potContext.getByRole('button', { name: 'Save details' }).click();
    const committed = await localSave;
    await potContext.getByText('Coir and bark', { exact: true }).waitFor();

    // A second client can commit while this tab is waiting on its original GET.
    const laterSave = await page.request.patch(committed.url(), {
      headers: { 'X-Petey-Garden': await request.headerValue('X-Petey-Garden') },
      data: { potting_mix: 'Bark and pumice' },
    });
    assert.equal(laterSave.status(), 200);
    resumeRead.resolve();
    await potContext.getByText('Bark and pumice', { exact: true }).waitFor({ timeout: 10000 });
  } finally {
    resumeRead.resolve();
  }

  await gardenNav.click();
  await firstPalm.getByRole('button', { name: 'Inspect' }).click();
  const palmStage = page.locator('canvas[data-stage-model="areca-palm"]');
  await palmStage.waitFor();
  const activePalmName = page.getByRole('heading', { name: palmNames[0], exact: true });
  await activePalmName.waitFor();
  assert(await activePalmName.evaluate(node => node.scrollWidth <= node.clientWidth));
  const switcher = page.getByRole('button', { name: palmNames[0], exact: true });
  await switcher.click();
  const options = page.getByRole('group', { name: 'Switch active plant' });
  const sofaPalm = options.getByText(palmNames[1], { exact: true });
  assert(await sofaPalm.evaluate(node => node.scrollWidth <= node.clientWidth));
  await switcher.press('Escape');
  await options.waitFor({ state: 'hidden' });
  assert(await switcher.evaluate(node => document.activeElement === node));
  if (shots) await page.screenshot({ path: resolve(shots, 'petey-areca-mobile.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await palmStage.waitFor();
  await page.getByRole('heading', { name: palmNames[0], exact: true }).waitFor();
  if (shots) await page.screenshot({ path: resolve(shots, 'petey-areca-desktop.png'), fullPage: true });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 375, height: 812 });

  await navigation.getByRole('button', { name: 'More', exact: true }).click();
  const roster = page.getByRole('region', { name: 'Botanical Companion Roster' });
  assert.equal(await roster.getByRole('article').count(), SPECIES_ASSET_MANIFEST.length);
  assert.equal(await roster.locator('canvas').count(), 0, 'The shelf must not mount one canvas per model');
  assert.equal(await roster.locator('img[loading="lazy"]').count(), SPECIES_ASSET_MANIFEST.length);
  const rosterCard = roster.getByRole('article').first();
  const firstCompanion = SPECIES_ASSET_MANIFEST[0];
  assert(await rosterCard.getByText(firstCompanion.traitLabel, { exact: true }).isVisible());
  assert(await rosterCard.getByText(`3D: ${firstCompanion.assetStatus}`, { exact: true }).isVisible());
  await page.setViewportSize({ width: 1440, height: 900 });
  await rosterCard.hover();
  await page.waitForFunction(() => {
    const card = document.querySelector('[aria-labelledby="pals-catalog-heading"] article');
    return getComputedStyle(card).translate === '0px -2px';
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const reducedCard = await rosterCard.evaluate(card => {
    const { translate, transitionProperty } = getComputedStyle(card);
    const portrait = getComputedStyle(card.querySelector('img'));
    return { translate, transitionProperty, scale: portrait.scale, portraitTransition: portrait.transitionProperty };
  });
  assert.deepEqual(reducedCard, {
    translate: 'none', transitionProperty: 'border-color, box-shadow', scale: 'none', portraitTransition: 'none',
  });
  for (const width of [1024, 768, 390, 320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Roster overflows at ${width}px`);
  }
  if (shots) await page.screenshot({ path: resolve(shots, 'petey-plant-pals-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'Open Plant Lab', exact: true }).click();
  await page.getByRole('button', { name: 'Back to Petey Plant' }).waitFor();
  await page.getByText('Plant Lab · Synthetic experimental demo').waitFor();
  assert.deepEqual(errors, []);
  console.log('Garden browser journey passed. Checkup persisted wet soil, withheld advice for surface-only dryness, and a watering retry after a lost response produced one event.');
} finally {
  await browser.close();
}
