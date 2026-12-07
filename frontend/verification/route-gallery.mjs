import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { expect } from '@playwright/test';

const base = process.argv[2] ?? 'http://127.0.0.1:3000';
const output = process.argv[3] ?? 'verification/route-gallery';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PETEY_BROWSER_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
});
const captures = [];
const errors = [];

async function capture(page, name, width, ready) {
  await ready;
  await page.evaluate(() => document.fonts.ready);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    `${name} overflows at ${width}px`);
  const file = `${name}-${width}.png`;
  await page.screenshot({ path: resolve(output, file), fullPage: true, animations: 'disabled', timeout: 20000 });
  captures.push({ name, width, file, route: new URL(page.url()).search || '/' });
  console.log(file);
}

try {
  for (const [width, height] of [[1440, 960], [375, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, timezoneId: 'Asia/Yangon',
      ...(width === 375 ? { isMobile: true, hasTouch: true } : {}) });
    const key = randomUUID();
    await context.addInitScript((id) => localStorage.setItem('petey-garden-key-v1', id), key);
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push({ route: page.url(), stack: error.stack }));
    await page.goto(base);
    await capture(page, '01-empty-home', width, page.getByRole('heading', { name: 'Add your first houseplant' }).waitFor());
    await page.getByRole('button', { name: 'Add your plant' }).click();
    await capture(page, '02-add-species', width, page.getByRole('heading', { name: 'Choose your plant species' }).waitFor());
    await page.getByRole('textbox', { name: 'Search species' }).fill('Monstera deliciosa');
    await page.getByRole('button', { name: 'Monstera Monstera deliciosa', exact: true }).click();
    await capture(page, '02b-add-name-and-drainage', width, page.getByRole('heading', { name: 'Name your plant' }).waitFor());
    const plants = [['Window Monstera', 'Monstera deliciosa'], ['Kitchen Pothos', 'Epipremnum aureum']];
    let monstera;
    for (const [name, species_id] of plants) {
      const id = randomUUID();
      const response = await context.request.post(`${base}/api/v1/garden/plants`, {
        headers: { 'X-Petey-Garden': key }, data: { id, name, species_id, drainage: 'yes' },
      });
      assert(response.ok(), await response.text());
      if (!monstera) monstera = id;
    }
    await page.goto(base);
    const switcher = page.getByRole('button', { name: /^(Window Monstera|Kitchen Pothos)$/ });
    await switcher.click();
    await page.getByRole('group', { name: 'Switch active plant' }).getByRole('button', { name: /Window Monstera/ }).click();
    const stage = page.getByRole('region', { name: 'Interactive plant companion stage' });
    await capture(page, '03-monstera-home', width, stage.locator('canvas[data-stage-model="monstera"]').waitFor());
    await page.getByRole('button', { name: 'Outdoor weather atmosphere settings' }).click();
    await capture(page, '04-atmosphere-popover', width, page.getByRole('dialog', { name: 'Outdoor weather atmosphere' }).waitFor());
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Outdoor weather atmosphere' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Outdoor weather atmosphere settings' })).toBeFocused();
    const nav = page.getByRole('navigation', { name: width === 375 ? 'Primary mobile navigation' : 'Primary', exact: true });
    await nav.getByRole('button', { name: /My Garden/ }).click();
    await capture(page, '05-my-garden', width, page.getByRole('heading', { name: 'Window Monstera' }).waitFor());
    await page.goto(`${base}/?action=profile&plant=${monstera}`);
    await capture(page, '06-plant-profile-history', width, page.getByRole('heading', { name: 'Care & observation history' }).waitFor());
    await page.getByRole('button', { name: 'Update observations' }).click();
    const checkup = page.getByRole('dialog', { name: 'Window Monstera' });
    await capture(page, '07-checkup', width, checkup.getByRole('radio', { name: 'Wet or soggy', exact: true }).waitFor());
    await checkup.getByRole('radio', { name: 'Wet or soggy', exact: true }).check();
    await checkup.getByRole('button', { name: 'See next step', exact: true }).click();
    await capture(page, '08-checkup-hold', width, checkup.getByRole('heading', { name: 'Hold off on watering' }).waitFor());
    await checkup.getByRole('button', { name: 'Save observation', exact: true }).click();
    await capture(page, '09-checkup-receipt', width, checkup.getByText('Observation saved.', { exact: true }).waitFor());
    await page.goto(`${base}/?action=profile&plant=${randomUUID()}`);
    await capture(page, '10-missing-profile', width, page.getByRole('heading', { name: /unavailable|not found/i }).waitFor());
    for (const [view, name, heading] of [
      ['lens', '11-lens', 'Identify a plant'],
      ['care', '12-care-and-alerts', 'Care & Alert Center'],
      ['more', '13-settings', 'More from Petey Plant'],
    ]) {
      await page.goto(`${base}/?view=${view}`);
      await capture(page, name, width, page.getByRole('heading', { name: heading, exact: true }).waitFor());
    }
    await page.getByRole('button', { name: 'Start condition check' }).click();
    await capture(page, '14-plant-health', width, page.getByRole('dialog').waitFor());
    await page.goto(`${base}/?view=lab`);
    await page.getByText('Plant Lab · Synthetic experimental demo', { exact: true }).waitFor();
    await page.locator('canvas').waitFor();
    await capture(page, '15-plant-lab-synthetic', width, page.locator('#terrarium').getByText(/VPD_leaf/).waitFor());
    await expect(page.locator('#terrarium .ledger-badge.whitespace-nowrap')).toHaveCount(3);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    const ledgerRow = page.getByRole('button', { name: 'Microclimate Check-In', exact: true });
    await expect(ledgerRow).toHaveCSS('background-color', 'rgb(40, 51, 42)');
    await expect(ledgerRow.locator('.font-bold')).toHaveCSS('color', 'rgb(242, 239, 227)');
    await expect(ledgerRow.locator('.text-inksoft').last()).toHaveCSS('color', 'rgb(185, 189, 178)');
    if (width === 1440) {
      await ledgerRow.hover();
      await expect(ledgerRow).toHaveCSS('background-color', 'rgb(35, 44, 36)');
    }
    await page.getByRole('button', { name: 'Switch to light mode' }).click();
    await page.getByRole('button', { name: 'Microclimate Check-In', exact: true }).click();
    await capture(page, '16-lab-microclimate-check-in', width, page.getByRole('dialog').waitFor());
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.getByRole('button', { name: /Precision Leaching Irrigation/ }).click();
    await capture(page, '17-lab-irrigation-lock', width, page.getByText('Locked — do not water yet', { exact: true }).waitFor());
    await page.getByRole('button', { name: 'Close quest' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.getByRole('button', { name: 'Back to Petey Plant' }).click();
    await page.getByRole('heading', { name: 'More from Petey Plant' }).waitFor();
    await context.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await writeFile(resolve(output, 'captures.json'), JSON.stringify({ captures, errors }, null, 2));
}


