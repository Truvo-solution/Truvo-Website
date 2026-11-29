import { expect, test } from '@playwright/test';

// P2: content is server-rendered, so it is available without JavaScript (SEO, slow devices).
test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('all key content is present in the HTML', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      /Make your next\s*move matter\./,
    );
    for (const id of ['services', 'work', 'approach', 'about', 'contact']) {
      await expect(page.locator(`#${id}`), `#${id} rendered`).toBeAttached();
    }
    await expect(
      page.getByRole('heading', { name: 'Strategy & digital marketing' }),
    ).toBeAttached();
    await expect(page.getByLabel('Your name')).toBeAttached();
    await expect(page.getByRole('link', { name: 'TRUVO home' }).first()).toBeAttached();
  });

  test('hero shows the static fallback visual instead of an empty 3D stage', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.hero-3d-fallback')).toBeVisible();
  });
});

test('hero headline is visible quickly, before the 3D scene loads', async ({ page }) => {
  await page.route(/\/_astro\/three\./, async (route) => {
    // Hold the 3D library back to prove the headline does not depend on it.
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    await route.continue();
  });
  const started = Date.now();
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(Date.now() - started).toBeLessThan(2_500);
});
