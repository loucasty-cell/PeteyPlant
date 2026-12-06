import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { SPECIES_ASSET_MANIFEST } from '../src/lib/three/speciesAssetRegistry.ts';

const url = process.argv[2] ?? process.env.PETEY_TEST_URL ?? 'http://localhost:3000';
const shots = process.argv[3] ?? process.env.PETEY_SCREENSHOTS;
const plantsPath = /\/api\/v1\/garden\/plants$/;
const plantPath = /\/api\/v1\/garden\/plants\/[^/]+$/;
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

async function allowHeldGardenResponses(page) {
  // The fixture deliberately pauses responses for longer than a live request
  // can wait on a loaded test runner. Routes still fail explicitly when tested.
  const restoreTimeout = await page.evaluateHandle(() => {
    const nativeTimeout = AbortSignal.timeout;
    AbortSignal.timeout = (delay) => nativeTimeout.call(AbortSignal, Math.max(delay, 30_000));
    return () => { AbortSignal.timeout = nativeTimeout; };
  });
  return async () => {
    await restoreTimeout.evaluate((restore) => restore());
    await restoreTimeout.dispose();
  };
}

async function holdGardenResponse(page, path = plantPath) {
  const committed = Promise.withResolvers();
  const release = Promise.withResolvers();
  const delivered = Promise.withResolvers();
  // The caller may await another browser action before reading either result.
  void committed.promise.catch(() => {});
  void delivered.promise.catch(() => {});
  let started = false;
  const deadline = setTimeout(() => {
    committed.reject(new Error(`No completed Garden response for ${path} within 15 seconds`));
  }, 15_000);
  const handler = async (route) => {
    started = true;
    try {
      const response = await route.fetch({ timeout: 15_000 });
      clearTimeout(deadline);
      committed.resolve({ response, request: route.request() });
      await release.promise;
      await route.fulfill({ response });
      delivered.resolve();
    } catch (error) {
      clearTimeout(deadline);
      committed.reject(error);
      delivered.reject(error);
    }
  };
  try {
    await page.route(path, handler, { times: 1 });
  } catch (error) {
    clearTimeout(deadline);
    throw error;
  }
  return {
    committed: committed.promise,
    release: release.resolve,
    async finish() {
      clearTimeout(deadline);
      release.resolve();
      if (started) await delivered.promise;
      else await page.unroute(path, handler);
    },
  };
}

async function verifyGardenSaveOrdering(page, potContext, calendarLink) {
  const beginWatering = page.getByRole('button', { name: 'Begin watering', exact: true });
  const edit = potContext.getByRole('button', { name: 'Edit species & pot' });
  const save = potContext.getByRole('button', { name: 'Save details' });
  const refresh = () => page.evaluate(() => window.dispatchEvent(new Event('online')));
  const mix = (value) => potContext.getByText(value, { exact: true });
  const moistHold = page.getByRole('heading', { name: 'Do not water yet', exact: true });
  const isRead = (request) => request.method() === 'GET' && plantsPath.test(request.url());
  let reads = 0;
  const trackRead = (request) => {
    if (isRead(request)) reads += 1;
  };
  const waitForRead = () => page.waitForRequest(isRead, { timeout: 10000 });
  const openMixEditor = async (value) => {
    await edit.click();
    await potContext.getByLabel('Potting mix (optional)').fill(value);
  };
  const setServerMix = async (patchUrl, request, plantId, value) => {
    const response = await page.request.patch(patchUrl, {
      headers: { 'X-Petey-Garden': await request.headerValue('X-Petey-Garden') },
      data: { potting_mix: value },
    });
    assert.equal(response.status(), 200);
    const record = await response.json();
    assert.equal(record.id, plantId);
    assert.equal(record.potting_mix, value);
  };
  const verifyReload = async (plantId, value, decision) => {
    const reopened = await page.context().newPage();
    try {
      const link = new URL(url);
      link.search = new URLSearchParams({ plant: plantId, action: 'profile' });
      await reopened.goto(link.href);
      await reopened.reload();
      await reopened.getByRole('heading', { name: 'Window Monstera', exact: true }).waitFor();
      await reopened.getByRole('region', { name: 'Pot, substrate & environment' }).getByText(value, { exact: true }).waitFor();
      await reopened.getByRole('heading', { name: decision, exact: true }).waitFor();
    } finally {
      await reopened.close();
    }
  };

  const restoreTimeout = await allowHeldGardenResponses(page);
  const staleRead = Promise.withResolvers();
  const releaseRead = Promise.withResolvers();
  const releaseFollowup = Promise.withResolvers();
  let heldSave;
  const failFollowup = Promise.withResolvers();
  page.on('request', trackRead);
  try {
    await calendarLink.waitFor();
    await openMixEditor('Coir and bark');
    await page.route(plantsPath, async (route) => {
      const response = await route.fetch();
      staleRead.resolve({ response, request: route.request() });
      await releaseRead.promise;
      await route.fulfill({ response });
    }, { times: 1 });
    const savingRead = waitForRead();
    await refresh();
    await savingRead;
    const { response, request } = await staleRead.promise;
    assert.equal(response.status(), 200);
    const recorded = (await response.json()).find(({ name }) => name === 'Window Monstera');
    assert.equal(recorded.potting_mix, 'Bark, perlite and coir', 'Capture the real snapshot before either PATCH');
    const patchUrl = request.url() + '/' + recorded.id;
    await calendarLink.waitFor({ state: 'hidden' });
    assert.equal(await beginWatering.count(), 0);

    await save.click();
    await mix('Coir and bark').waitFor();
    await setServerMix(patchUrl, request, recorded.id, 'Bark and pumice');
    await page.route(plantsPath, async (route) => {
      await releaseFollowup.promise;
      await route.continue();
    }, { times: 1 });
    const forwardFollowup = waitForRead();
    releaseRead.resolve();
    await forwardFollowup;
    assert.equal(await calendarLink.count(), 0, 'Calendar stays suspended through the follow-up read');
    assert.equal(await beginWatering.count(), 0);
    assert.equal(await mix('Bark, perlite and coir').count(), 0, 'The captured pre-save snapshot must never replace the local save');
    releaseFollowup.resolve();
    await mix('Bark and pumice').waitFor();
    await calendarLink.waitFor();
    assert.equal(reads, 2, 'Forward ordering needs exactly one follow-up read');
    await verifyReload(recorded.id, 'Bark and pumice', 'No watering needed');

    await openMixEditor('Orchid bark');
    heldSave = await holdGardenResponse(page);
    await save.click();
    const { response: committed, request: patchRequest } = await heldSave.committed;
    assert.equal(committed.status(), 200);
    const saved = await committed.json();
    assert.equal(saved.id, recorded.id);
    assert.equal(saved.potting_mix, 'Orchid bark', 'The held PATCH must already have committed');
    assert.equal(saved.status, 'rest');
    await setServerMix(patchUrl, patchRequest, saved.id, 'Pumice and bark');
    const laterCare = await page.request.post(`${patchUrl}/care`, {
      headers: { 'X-Petey-Garden': await patchRequest.headerValue('X-Petey-Garden') },
      data: { id: randomUUID(), kind: 'moist' },
    });
    assert.equal(laterCare.status(), 200);
    assert.equal((await laterCare.json()).status, 'wait');
    await refresh();
    await mix('Pumice and bark').waitFor();
    await moistHold.waitFor();
    await calendarLink.waitFor();
    assert.equal(reads, 3, 'The later server record is visible before the older PATCH response');

    await page.route(plantsPath, async (route) => {
      await failFollowup.promise;
      await route.abort();
    }, { times: 1 });
    if (heldSave) await heldSave.finish();
    await edit.waitFor();
    assert.equal(await mix('Pumice and bark').count(), 1, 'A late PATCH must preserve the newer accepted snapshot');
    assert.equal(await moistHold.count(), 1, 'The late PATCH must preserve the more recent care decision');
    assert.equal(await mix('Orchid bark').count(), 0);
    await calendarLink.waitFor({ state: 'hidden' });
    assert.equal(await beginWatering.count(), 0);

    failFollowup.resolve();
    const retry = page.getByRole('button', { name: 'Refresh garden', exact: true });
    await retry.waitFor();
    assert.equal(await calendarLink.count(), 0, 'Failed reconciliation must keep the calendar suspended');
    assert.equal(await beginWatering.count(), 0);
    assert.equal(await mix('Pumice and bark').count(), 1);
    await retry.click();
    await retry.waitFor({ state: 'hidden' });
    await calendarLink.waitFor();
    assert.equal(await mix('Pumice and bark').count(), 1);
    assert.equal(reads, 5, 'Retry must issue a single fresh read');
    await verifyReload(saved.id, 'Pumice and bark', 'Do not water yet');

    await openMixEditor('Bark, pumice and coir');
    await save.click();
    await mix('Bark, pumice and coir').waitFor();
    assert.equal(reads, 5, 'A save with no overlapping read must avoid fetching the collection again');

    await openMixEditor('Coir, bark and pumice');
    await page.route(plantPath, async (route) => {
      const response = await route.fetch();
      assert.equal(response.status(), 200);
      await route.abort();
    }, { times: 1 });
    const lostSaveRead = waitForRead();
    void lostSaveRead.catch(() => {});
    await save.click();
    await lostSaveRead;
    await potContext.getByRole('alert').waitFor();
    await potContext.getByRole('button', { name: 'Cancel', exact: true }).click();
    await mix('Coir, bark and pumice').waitFor();
    await calendarLink.waitFor();
  } finally {
    releaseRead.resolve();
    releaseFollowup.resolve();
    heldSave?.release();
    failFollowup.resolve();
    page.off('request', trackRead);
    await restoreTimeout();
  }

  await page.reload();
  await page.getByRole('navigation', { name: 'Primary mobile navigation' })
    .getByRole('button', { name: 'My Garden', exact: true }).click();
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('heading', { name: 'Window Monstera', exact: true }).waitFor();
  await mix('Coir, bark and pumice').waitFor();
  await calendarLink.waitFor();
  assert.equal(await beginWatering.count(), 0, 'Reload must preserve the later care decision for the same pot');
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

    // Keep the app shell available while the saved Garden request loses its network.
    // Playwright then delivers an actual browser online event on reconnect.
    await orchidPage.route(plantsPath, (route) => route.abort('internetdisconnected'), { times: 1 });
    await orchidPage.reload();
    await orchidPage.getByRole('heading', { name: 'Plant profile unavailable offline' }).waitFor();
    const orchidContext = orchidPage.context();
    await orchidContext.setOffline(true);
    await orchidPage.waitForFunction(() => !navigator.onLine);
    await orchidContext.setOffline(false);
    await orchidPage.getByRole('heading', { name: 'Desk Orchid', exact: true }).waitFor({ timeout: 10000 });

    await orchidContext.setOffline(true);
    await orchidPage.getByRole('button', { name: 'Refresh garden', exact: true }).waitFor({ timeout: 10000 });
    assert.equal(await orchidPage.getByRole('heading', { name: 'Desk Orchid', exact: true }).count(), 1);
    const freshGarden = orchidPage.waitForResponse((response) =>
      response.request().method() === 'GET' && plantsPath.test(response.url()) && response.ok());
    await orchidContext.setOffline(false);
    assert((await (await freshGarden).json()).some((plant) => plant.id === orchid.id));
    await orchidPage.getByRole('button', { name: 'Refresh garden', exact: true }).waitFor({ state: 'hidden' });

    await orchidPage.route(plantsPath, (route) => route.abort('internetdisconnected'), { times: 1 });
    await orchidPage.reload();
    await orchidPage.getByRole('heading', { name: 'Plant profile unavailable offline' }).waitFor();
    await orchidPage.getByRole('button', { name: 'Open My Garden', exact: true }).click();
    const collection = orchidPage.getByRole('region', { name: 'My Garden', exact: true });
    await collection.waitFor();
    await orchidContext.setOffline(true);
    await orchidPage.waitForFunction(() => !navigator.onLine);
    await orchidContext.setOffline(false);
    const recoveredOrchid = collection.getByRole('listitem', { name: 'Desk Orchid', exact: true });
    await recoveredOrchid.waitFor({ timeout: 10000 });
    await orchidPage.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await recoveredOrchid.count(), 1, 'Reconnect must keep the owner in the collection they chose');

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

  const reconnectPage = await browser.newPage({ viewport: { width: 375, height: 812 } });
  try {
    await reconnectPage.route(plantsPath, (route) => route.fulfill({ status: 503 }), { times: 1 });
    const lensLink = new URL(url);
    lensLink.searchParams.set('view', 'lens');
    await reconnectPage.goto(lensLink.href);
    await reconnectPage.getByRole('button', { name: 'Search by plant name' }).click();
    await reconnectPage.getByRole('button', { name: /not sure which species/ }).click();
    await reconnectPage.getByLabel('Plant nickname').fill('Reconnect Fern');
    const restoreTimeout = await allowHeldGardenResponses(reconnectPage);
    const context = reconnectPage.context();
    const held = await holdGardenResponse(reconnectPage, plantsPath);
    let savedPlant;
    try {
      await context.setOffline(true);
      await reconnectPage.waitForFunction(() => !navigator.onLine);
      await context.setOffline(false);
      const { response } = await held.committed;
      assert.deepEqual(await response.json(), [], 'The reconnect snapshot must predate the new plant');
      const saved = reconnectPage.waitForResponse((reply) =>
        reply.request().method() === 'POST' && plantsPath.test(reply.url()) && reply.ok());
      await reconnectPage.getByRole('button', { name: 'Save plant' }).click();
      savedPlant = await (await saved).json();
      assert.equal(savedPlant.name, 'Reconnect Fern');
      await reconnectPage.getByLabel('Plant nickname').waitFor({ state: 'hidden' });
    } finally {
      await held.finish();
      await restoreTimeout();
    }
    await reconnectPage.getByRole('heading', { name: 'Reconnect Fern', exact: true }).waitFor({ timeout: 10000 });
    const profileLink = new URL(url);
    profileLink.search = new URLSearchParams({ plant: savedPlant.id, action: 'profile' });
    await reconnectPage.goto(profileLink.href);
    await reconnectPage.reload();
    await reconnectPage.getByRole('heading', { name: 'Reconnect Fern', exact: true }).waitFor();
  } finally {
    await reconnectPage.close();
  }

  const staleCheckupContext = await browser.newContext({
    viewport: { width: 375, height: 812 },
    reducedMotion: 'reduce',
  });
  const staleCheckupPage = await staleCheckupContext.newPage();
  try {
    const firstRead = staleCheckupPage.waitForRequest((request) =>
      request.method() === 'GET' && plantsPath.test(request.url()));
    await staleCheckupPage.goto(url);
    const gardenRead = await firstRead;
    const headers = { 'X-Petey-Garden': await gardenRead.headerValue('X-Petey-Garden') };
    const plant = {
      id: randomUUID(), name: 'Checkup Refresh Monstera', species_id: 'Monstera deliciosa', drainage: 'yes',
    };
    const created = await staleCheckupPage.request.post(gardenRead.url(), { headers, data: plant });
    assert.equal(created.status(), 200);
    const profileLink = new URL(url);
    profileLink.search = new URLSearchParams({ plant: plant.id, action: 'check' });
    await staleCheckupPage.goto(profileLink.href);
    const checkup = staleCheckupPage.getByRole('dialog', { name: plant.name });
    const next = checkup.getByRole('button', { name: 'See next step', exact: true });
    const followUp = checkup.getByRole('button', { name: 'Answer follow-up', exact: true });
    const wateringAdvice = checkup.getByRole('heading', { name: 'The mix is ready for watering', exact: true });
    await checkup.getByRole('radio', { name: 'Dry', exact: true }).check();
    await next.click();
    await followUp.click();
    await checkup.getByRole('radio', { name: 'At the depth described above', exact: true }).check();
    await next.click();
    await followUp.click();
    await checkup.getByRole('radio', { name: 'I looked and saw none', exact: true }).check();
    await next.click();
    await wateringAdvice.waitFor();

    const plantApi = `${gardenRead.url()}/${plant.id}`;
    const otherClient = await staleCheckupContext.newPage();
    try {
      const saved = await otherClient.request.post(`${plantApi}/assessments/${randomUUID()}/confirm`, {
        headers,
        data: {
          soil: 'wet', standing_water: 'yes', based_on: null, captured_at: new Date().toISOString(),
        },
      });
      assert.equal(saved.status(), 200);
      assert.equal((await saved.json()).watering_locked, true);
    } finally {
      await otherClient.close();
    }

    const freshGarden = staleCheckupPage.waitForResponse((response) =>
      response.request().method() === 'GET' && plantsPath.test(response.url()) && response.ok());
    await staleCheckupPage.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const freshPlants = await (await freshGarden).json();
    assert.equal(freshPlants.find(({ id }) => id === plant.id)?.watering_locked, true);
    await checkup.getByRole('button', { name: 'Review observations', exact: true }).waitFor({ timeout: 10000 });
    assert.equal(await wateringAdvice.count(), 0, 'A fresh wet hold must invalidate the earlier dry Checkup');
    assert.equal(await checkup.getByRole('button', { name: 'Save observation', exact: true }).count(), 0);
    await checkup.getByRole('button', { name: 'Review observations', exact: true }).click();
    await checkup.getByRole('radio', { name: 'Wet or soggy', exact: true }).check();
    await next.click();
    await checkup.getByRole('heading', { name: 'Hold off on watering', exact: true }).waitFor();

    const lostReply = Promise.withResolvers();
    await staleCheckupPage.route('**/api/v1/garden/plants/*/assessments/*/confirm', async (route) => {
      try {
        const response = await route.fetch({ timeout: 10000 });
        const assessmentId = new URL(route.request().url()).pathname.split('/').at(-2);
        lostReply.resolve({ response, assessmentId });
      } catch (error) {
        lostReply.resolve({ error });
      } finally {
        await route.abort();
      }
    }, { times: 1 });
    const refreshed = staleCheckupPage.waitForResponse((response) =>
      response.request().method() === 'GET' && plantsPath.test(response.url()) && response.ok());
    await checkup.getByRole('button', { name: 'Save observation', exact: true }).click();
    const savedPlants = await (await refreshed).json();
    const { response, assessmentId, error } = await lostReply.promise;
    if (error) throw error;
    assert.equal(response.status(), 200);
    const savedHistory = savedPlants.find(({ id }) => id === plant.id).history;
    assert.equal(savedHistory.filter(({ id }) => id === assessmentId).length, 1);
    await checkup.getByText('Observation saved.', { exact: true }).waitFor({ timeout: 10000 });
    assert.equal(await checkup.getByRole('button', { name: 'Save observation', exact: true }).count(), 0);
    await staleCheckupPage.waitForFunction((id) => sessionStorage.getItem(`petey-checkup-draft:${id}`) === null, plant.id);
    await checkup.getByRole('button', { name: 'Done', exact: true }).click();
  } finally {
    await staleCheckupContext.close();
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
  const restoreCheckupTimeout = await allowHeldGardenResponses(page);
  const heldCheckup = await holdGardenResponse(page, confirmRoute);
  try {
    await saveObservation.click();
    const { response } = await heldCheckup.committed;
    assert.equal(response.status(), 200);
    assert.equal((await response.json()).status, 'wait');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await history.getByText('Reported wet potting mix', { exact: true }).waitFor();
  } finally {
    await heldCheckup.finish();
    await restoreCheckupTimeout();
  }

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
  await gardenContext.setOffline(true);
  await dialog.getByRole('heading', { name: 'Checkup needs a fresh connection' }).waitFor();
  assert.equal(await dialog.getByRole('heading', { name: 'The mix is ready for watering' }).count(), 0);
  assert.equal(await saveObservation.count(), 0);
  await gardenContext.setOffline(false);
  await dialog.getByRole('button', { name: 'Review observations', exact: true }).click();
  assert(await dialog.getByRole('radio', { name: 'Dry', exact: true }).isChecked(), 'Reconnect should keep the unsaved observation');
  await nextStep.click();
  await dialog.getByRole('heading', { name: 'The mix is ready for watering' }).waitFor();
  await saveObservation.click();
  await dialog.getByText('Observation saved.', { exact: true }).waitFor();
  assert.equal(await dialog.getByText('Next step', { exact: true }).count(), 0, 'A save receipt must not repeat its earlier care advice');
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

  // This tab commits a pot edit before recording care, but receives the care
  // response first. Both successful writes return complete records for the pot.
  const restoreTimeout = await allowHeldGardenResponses(page);
  const heldPotEdit = await holdGardenResponse(page);
  try {
    const editPot = potContext.getByRole('button', { name: 'Edit species & pot' });
    await editPot.click();
    await potContext.getByLabel('Potting mix (optional)').fill('Bark, perlite and coir');
    await potContext.getByRole('button', { name: 'Save details' }).click();
    const { response: committedPot } = await heldPotEdit.committed;
    assert.equal(committedPot.status(), 200);
    const priorPot = await committedPot.json();
    assert.equal(priorPot.potting_mix, 'Bark, perlite and coir');
    assert.equal(priorPot.history.some(({ kind }) => kind === 'watered'), false);
    const carePath = /\/api\/v1\/garden\/plants\/[^/]+\/care$/;
    await page.getByRole('button', { name: 'Begin watering', exact: true }).click();
    const confirmWatered = page.getByRole('button', { name: 'Confirm watered', exact: true });
    const careResponse = page.waitForResponse((response) =>
      response.request().method() === 'POST' && carePath.test(response.url()));
    await confirmWatered.click();
    const committedResponse = await careResponse;
    assert.equal(committedResponse.status(), 200);
    const careRequest = committedResponse.request();
    const committedCare = careRequest.postDataJSON();
    assert.equal(committedCare.kind, 'watered');
    await loggedWatering.waitFor();
    await calendarLink.waitFor();
    const retry = await page.request.post(careRequest.url(), {
      headers: { 'X-Petey-Garden': await careRequest.headerValue('X-Petey-Garden') },
      data: committedCare,
    });
    assert.equal(retry.status(), 200);
    assert.equal((await retry.json()).history.filter(({ kind }) => kind === 'watered').length, 1);

    const resumeRead = Promise.withResolvers();
    try {
      const reconcile = page.waitForRequest((request) =>
        request.method() === 'GET' && plantsPath.test(request.url()), { timeout: 10000 });
      void reconcile.catch(() => {});
      await page.route(plantsPath, async (route) => {
        await resumeRead.promise;
        await route.continue();
      }, { times: 1 });
      heldPotEdit.release();
      await editPot.waitFor();
      assert.equal(await loggedWatering.count(), 1, 'The older pot response must preserve the logged watering');
      await reconcile;
      await calendarLink.waitFor({ state: 'hidden' });
    } finally {
      resumeRead.resolve();
    }
    await calendarLink.waitFor();
  } finally {
    await heldPotEdit.finish();
    await restoreTimeout();
  }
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
  await revisit.getByRole('navigation', { name: 'Primary mobile navigation' })
    .getByRole('button', { name: 'Home', exact: true }).click();
  const cachedSchedule = revisit.getByText('Next estimated soil check:', { exact: false });
  await cachedSchedule.waitFor();
  await gardenContext.setOffline(true);
  await refresh.waitFor();
  assert.equal(await cachedSchedule.count(), 0, 'An offline Garden must not show a cached estimate as its next check');
  await revisit.getByText('Refresh Garden for the next soil check.', { exact: true }).waitFor();
  await gardenContext.setOffline(false);
  await cachedSchedule.waitFor();
  await revisit.close();
  await page.reload();
  await navigation.getByRole('button', { name: 'My Garden', exact: true }).click();
  await profileButton.click();
  await loggedWatering.waitFor();
  assert.equal(await loggedWatering.count(), 1);
  assert.equal(await history.getByRole('listitem').count(), 3);

  await verifyGardenSaveOrdering(page, potContext, calendarLink);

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
  await page.locator('#terrarium').getByText(/VPD_leaf/).waitFor();
  await page.getByRole('button', { name: 'Back to Petey Plant' }).click();
  await page.getByRole('heading', { name: 'More from Petey Plant' }).waitFor();
  assert.equal(await page.locator('#terrarium').count(), 0, 'Lab must remove its stage after returning');
  assert.deepEqual(errors, []);
  console.log('Garden browser journey passed. The same plant recovered after an offline restart and an in-session disconnect. A closed Checkup recovered its committed wet observation, surface-only dryness withheld advice, and replayed watering produced one event. Garden reconciled overlapping reads and same-pot writes, retried a failed refresh, and recovered a committed save with a lost response.');
} finally {
  await browser.close();
}
