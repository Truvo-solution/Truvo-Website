import { blockThirdParty, expect, test } from './support/fixtures';

test.beforeEach(async ({ page }) => {
  await blockThirdParty(page);
});

test.describe('mobile navigation', () => {
  test.skip(({ isMobile }) => !isMobile, 'mobile navigation only');

  test('Escape closes the menu and returns focus to the toggle (A-15)', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Open navigation menu' });
    await toggle.click();
    const nav = page.getByRole('navigation', { name: 'Primary navigation' });
    await expect(nav.getByRole('link', { name: 'Services' })).toBeFocused();
    await expect(page.locator('main')).toHaveAttribute('inert', '');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Open navigation menu' })).toBeFocused();
    await expect(page.locator('main')).not.toHaveAttribute('inert', '');
  });

  test('Tab stays inside the open menu', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    const header = page.locator('.site-header');
    for (let i = 0; i < 10; i += 1) {
      await page.keyboard.press('Tab');
      const insideMenu = await page.evaluate(() => {
        const active = document.activeElement;
        return Boolean(
          active?.closest('#primary-navigation') || active?.classList.contains('menu-toggle'),
        );
      });
      expect(insideMenu, `focus left the menu after ${i + 1} Tab presses`).toBe(true);
    }
    await expect(header).toBeVisible();
  });

  test('choosing a link closes the menu and scrolls to the section', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await page
      .getByRole('navigation', { name: 'Primary navigation' })
      .getByRole('link', { name: 'Contact' })
      .click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.getByRole('button', { name: 'Open navigation menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await expect(page.locator('#contact')).toBeInViewport({ ratio: 0.1 });
  });
});

test('in-page links outside React islands scroll smoothly to their target', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Explore what we do/ }).click();
  await expect(page).toHaveURL(/#services$/);
  await expect(page.locator('#services')).toBeInViewport({ ratio: 0.1 });
});

test('skip link moves focus to the main content', async ({ page, isMobile, browserName }) => {
  test.skip(
    isMobile || browserName === 'webkit',
    'keyboard Tab order is a desktop, non-WebKit concern',
  );
  await page.goto('/');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});
