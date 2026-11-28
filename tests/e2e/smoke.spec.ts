import { blockThirdParty, disableWebGL, expect, siteErrors, test } from './support/fixtures';

test.beforeEach(async ({ page }) => {
  await blockThirdParty(page);
});

test('home page loads with title, main heading and landmarks', async ({ page, pageErrors }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/Strategy/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeAttached();
  expect(siteErrors(pageErrors)).toEqual([]);
});

test('skip link is the first focusable element and targets main content', async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(isMobile, 'keyboard focus order is a desktop concern');
  test.skip(
    browserName === 'webkit',
    'WebKit only tabs to links with the "Press Tab to highlight each item" preference',
  );
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toHaveAttribute('href', '#main');
});

test('primary navigation scrolls to the services section', async ({ page, isMobile }) => {
  await page.goto('/');
  if (isMobile) {
    await page.getByRole('button', { name: /open navigation menu/i }).click();
  }
  await page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'Services' })
    .click();
  await expect(page).toHaveURL(/#services$/);
  await expect(page.locator('#services')).toBeInViewport({ ratio: 0.1 });
});

test('essential content stays available without WebGL', async ({ page, pageErrors }) => {
  await disableWebGL(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('#services')).toBeAttached();
  await expect(page.locator('#contact form')).toBeAttached();
  expect(siteErrors(pageErrors)).toEqual([]);
});

test('reduced-motion users see final content without entrance animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toBeVisible();
  // GSAP entrance tweens are skipped entirely, so the hero lead is fully opaque immediately.
  await expect(page.locator('.hero-copy__lead')).toHaveCSS('opacity', '1');
});
