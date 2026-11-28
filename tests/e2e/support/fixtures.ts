import { test as base, expect, type Page } from '@playwright/test';

/** Collects uncaught page errors and console errors for assertions. */
export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
    });
    await use(errors);
  },
});

export { expect };

/** Makes every WebGL context request fail, simulating devices/browsers without WebGL. */
export async function disableWebGL(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (/webgl/i.test(type)) return null;
      return (original as (...a: unknown[]) => RenderingContext | null).call(this, type, ...args);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
}

/** Third-party font requests are blocked in tests so runs are deterministic and offline-safe. */
export async function blockThirdParty(page: Page) {
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.abort());
}

/** Errors that come from blocked third-party requests, not from the site itself. */
export function siteErrors(errors: string[]) {
  return errors.filter(
    (e) => !/fonts\.(googleapis|gstatic)\.com|net::ERR_FAILED|ERR_BLOCKED/.test(e),
  );
}
