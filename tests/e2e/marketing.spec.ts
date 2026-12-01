import { expect, test } from '@playwright/test';

test('homepage hydrates, navigation works, and layout fits the viewport', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Make your next');
  await expect(page).toHaveTitle(/Nexus Lab/);
  expect(
    await page.locator('body').evaluate((element) => getComputedStyle(element).fontFamily),
  ).toContain('sans-serif');
  const toggle = page.getByRole('button', { name: 'Open navigation menu' });
  if (info.project.name.startsWith('mobile')) {
    await toggle.click();
    await expect(page.getByRole('button', { name: 'Close navigation menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
  }
  await page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'Contact', exact: true })
    .click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.locator('#contact')).toBeInViewport();
  await expect(page.getByLabel(/Your name/)).toBeVisible();
  if (info.project.name.startsWith('mobile'))
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath('contact.png') });
  expect(errors).toEqual([]);
});

test('contact validates in the browser and clearly reports preview mode', async ({ page }) => {
  await page.goto('/#contact', { waitUntil: 'domcontentloaded' });
  const submit = page.getByRole('button', { name: /SEND ENQUIRY/i });
  await submit.click();
  await expect(page.getByRole('status')).toHaveCount(0);
  await page.getByLabel(/Your name/).fill('Ada');
  await page.getByLabel(/Work email/).fill('ada@example.com');
  await page.getByLabel(/A little about/).fill('A new marketing website');
  await submit.click();
  await expect(page.getByRole('status')).toContainText('No message was delivered');
  await expect(page.getByLabel(/Your name/)).toHaveValue('Ada');
});

test('work filtering changes the visible concepts', async ({ page }) => {
  await page.goto('/#work', { waitUntil: 'domcontentloaded' });
  const group = page.getByRole('group', { name: 'Filter creative directions' });
  await group.getByRole('button', { name: 'Brand', exact: true }).click();
  await expect(group.getByRole('button', { name: 'Brand', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const filtered = await page.locator('.work-slide').count();
  expect(filtered).toBeGreaterThan(0);
  await group.getByRole('button', { name: 'All', exact: true }).click();
  expect(await page.locator('.work-slide').count()).toBeGreaterThan(filtered);
});

test('animated page mounts and scrolls without runtime errors', async ({ page }) => {
  // Headless CI can initialize WebGL and compile its first shaders in software.
  // Keep a bounded readiness wait without relaxing assertions for other tests.
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(
    page.locator('.hero-3d-canvas--ready, .hero-3d-fallback .hero-visual__core').first(),
  ).toBeVisible({ timeout: 30000 });
  await page.locator('#approach').scrollIntoViewIfNeeded();
  await expect(page.locator('#approach')).toBeVisible();
  const approach = page.locator('#approach');
  await expect(
    approach.getByRole('heading', { name: 'A clear path from ambition to action.' }),
  ).toBeVisible();
  await expect(page.locator('#primary-navigation a[href="#approach"]')).toHaveCount(0);
  await expect(page.locator('footer a[href="#approach"]')).toHaveCount(1);
  await expect(
    approach.getByRole('group', { name: 'Process stages' }).getByRole('button'),
  ).toHaveCount(4);
  await expect(
    approach.getByText(/Good work comes from a good process|Shared Direction/i),
  ).toHaveCount(0);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(page.getByLabel(/Your name/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('static content remains readable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Make your next');
    await expect(page.locator('#services')).toBeVisible();
    await expect(page.locator('#contact')).toBeVisible();
  } finally {
    await context.close();
  }
});

test('WebGL-unavailable devices receive a readable hero fallback', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof original>
    ) {
      if (String(args[0]).startsWith('webgl')) return null;
      return original.apply(this, args);
    } as typeof original;
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.hero-3d-fallback .hero-visual__core')).toContainText('STRATEGY');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.locator('#work').scrollIntoViewIfNeeded();
  await expect(page.locator('#work')).toBeInViewport();
  expect(errors).toEqual([]);
});

test('metadata routes and missing pages return correct responses', async ({ request }) => {
  expect((await request.get('/robots.txt')).status()).toBe(200);
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).not.toContain('<loc>/</loc>');
  expect((await request.get('/missing-page')).status()).toBe(404);
});
