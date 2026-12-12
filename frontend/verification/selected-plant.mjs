import { preview } from 'vite';
import { chromium } from 'playwright';

const server = await preview({ preview: { host: '127.0.0.1', port: 4813 } });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 844 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => {
    sessionStorage.setItem('petey-dev-preview-mode-v1', '1');
    sessionStorage.setItem('petey-preview-selected-plant-v1', 'preview-desk-pothos');
  });
  await page.goto(server.resolvedUrls.local[0]);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const heading = page.getByRole('heading', { name: 'Check on Desk Pothos' });
  await button('Symptom check').click();
  await heading.waitFor();
  await button('Close plant condition check').click();
  await page.locator('.petey-bottom-nav').getByText('Care', { exact: true }).click();
  await button('Condition check for Desk Pothos').click();
  await heading.waitFor();
  console.log('Selected plant retained for symptoms and Care.');
} finally {
  await browser.close();
  await server.close();
}
