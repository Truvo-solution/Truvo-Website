import { blockThirdParty, expect, test } from './support/fixtures';

test.beforeEach(async ({ page }) => {
  await blockThirdParty(page);
});

test('page identity is TRUVO in title, metadata and visible content', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/^TRUVO — /);
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', 'TRUVO');
  await expect(page.getByRole('link', { name: 'TRUVO home' }).first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const html = await page.content();
  expect(html).not.toMatch(/nexus/i);
});

test('favicon is the TRUVO mark and is served', async ({ request }) => {
  const res = await request.get('/favicon.svg');
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain('<title>TRUVO</title>');
});

test('no request goes to third-party font hosts (self-hosted fonts)', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) external.push(r.url());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(external).toEqual([]);
  const fontsLoaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('800 16px "Manrope Variable"');
  });
  expect(fontsLoaded).toBe(true);
});

test('sections without approved content are not rendered', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // No approved, permission-granted reviews exist yet (audit A-14).
  await expect(page.locator('.reviews-section, #reviews')).toHaveCount(0);
  // No verified email yet: no mailto link is offered.
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
});
