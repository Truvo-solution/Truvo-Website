import AxeBuilder from '@axe-core/playwright';
import { blockThirdParty, expect, test } from './support/fixtures';
import baseline from './a11y-baseline.json' with { type: 'json' };

/**
 * Ratchet: serious/critical axe violations must not grow beyond the recorded baseline
 * (audit A-16: contrast and font sizes). P2 fixes them and empties the baseline;
 * from then on any serious/critical violation fails the build.
 */
test('no new serious or critical accessibility violations on the home page', async ({ page }) => {
  await blockThirdParty(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  const allowed: Record<string, number> = baseline.allowed;
  const unexpected = blocking
    .filter((v) => v.nodes.length > (allowed[v.id] ?? 0))
    .map(
      (v) =>
        `${v.id} (${v.impact}): ${v.nodes.length} node(s), baseline ${allowed[v.id] ?? 0} — ${v.help}`,
    );

  expect(unexpected, 'new serious/critical accessibility violations').toEqual([]);
});
