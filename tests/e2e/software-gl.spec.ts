import { blockThirdParty, expect, siteErrors, test } from './support/fixtures';

// Runs only in the `software-gl-chromium` project (Chrome forced onto SwiftShader).
// Regression: with CPU-emulated WebGL the 3D scenes froze the page for more than 15 s.
test('software-rendered WebGL gets the static fallback and a responsive page', async ({
  page,
  pageErrors,
}) => {
  await blockThirdParty(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10_000 });

  const renderer = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  });
  expect(renderer, 'project must really run on a software renderer').toMatch(/swiftshader/i);

  // No WebGL scene is created anywhere on the page.
  await expect(page.locator('main canvas')).toHaveCount(0);

  // The main thread stays responsive: a trivial evaluation returns quickly.
  const started = Date.now();
  await page.evaluate(() => 1);
  expect(Date.now() - started).toBeLessThan(1_000);
  expect(siteErrors(pageErrors)).toEqual([]);
});
