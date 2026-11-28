import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { blockThirdParty, expect, test } from './support/fixtures';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function blockingViolations(page: Page, include?: string) {
  const builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  if (include) builder.include(include);
  const results = await builder.analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

test.beforeEach(async ({ page }) => {
  await blockThirdParty(page);
});

// Audit A-16 baseline is now empty: any serious/critical WCAG 2.2 AA violation fails.
test('home page has no serious or critical accessibility violations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // Let section islands hydrate so their interactive markup is scanned too.
  for (const id of ['services', 'work', 'approach', 'about', 'contact']) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await blockingViolations(page)).toEqual([]);
});

test('open mobile menu has no serious or critical violations', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile navigation only');
  await page.goto('/');
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeVisible();
  expect(await blockingViolations(page, '.site-header')).toEqual([]);
});
