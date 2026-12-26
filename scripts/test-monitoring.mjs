import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { SourceMap } from 'node:module';
import { build } from 'esbuild';
import { chromium, expect } from '@playwright/test';
import { monitoringCommand } from './prepare-monitoring.mjs';

// Test-only loopback fixture: every external request is intercepted, never delivered.
const root = path.resolve('.monitoring-test');
await mkdir(root, { recursive: true });
const filename = 'abcdef1234567890.js';
const server = createServer(async (request, response) => {
  if (request.url === '/') {
    response.setHeader('content-type', 'text/html');
    response.end(
      `<button id="error">Error</button><button id="rejection">Rejection</button><script src="/_next/static/chunks/${filename}"></script>`,
    );
  } else if (request.url === `/_next/static/chunks/${filename}`) {
    response.setHeader('content-type', 'text/javascript');
    response.end(await readFile(path.join(root, filename)));
  } else {
    response.writeHead(404);
    response.end();
  }
});
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
let browser;
try {
  const origin = `http://127.0.0.1:${server.address().port}`;
  await build({
    stdin: {
      contents: `import { initializeBrowserMonitoring } from './src/shared/lib/monitoring/browser.client';
initializeBrowserMonitoring();
document.getElementById('error').onclick = () => { setTimeout(() => { throw new Error('canary@example.com private-token'); }, 0); };
document.getElementById('rejection').onclick = () => { Promise.reject(new Error('canary@example.com private-token')); };`,
      resolveDir: process.cwd(),
      sourcefile: 'monitoring-fixture.ts',
    },
    bundle: true,
    minify: true,
    sourcemap: 'external',
    outfile: path.join(root, filename),
    platform: 'browser',
    define: {
      'process.env': JSON.stringify({
        NEXT_PUBLIC_SITE_URL: origin,
        NEXT_PUBLIC_MONITORING_DSN:
          'https://11111111111111111111111111111111@o1.ingest.sentry.io/1',
        NEXT_PUBLIC_MONITORING_RELEASE: 'truvo@test',
        NEXT_PUBLIC_MONITORING_ENVIRONMENT: 'staging',
      }),
    },
  });
  monitoringCommand(['sourcemap', 'inject', root], {
    ...process.env,
    SENTRY_AUTH_TOKEN: '',
  });
  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  });
  const page = await browser.newPage();
  const events = [];
  await page.route('**/*', async (route) => {
    const request = route.request();
    if (new URL(request.url()).origin === origin) return route.continue();
    if (request.url().startsWith('https://o1.ingest.sentry.io/api/1/envelope/')) {
      const lines = request.postData().split('\n');
      for (let index = 1; index < lines.length - 1; index += 2) {
        if (JSON.parse(lines[index]).type === 'event') events.push(JSON.parse(lines[index + 1]));
      }
      return route.fulfill({ status: 200, body: '{}' });
    }
    return route.abort();
  });
  await page.goto(origin);
  await page.click('#error');
  await expect.poll(() => events.length).toBe(1);
  await page.click('#rejection');
  await expect.poll(() => events.length).toBe(2);
  const map = new SourceMap(JSON.parse(await readFile(path.join(root, filename + '.map'), 'utf8')));
  for (const event of events) {
    assert.equal(event.release, 'truvo@test');
    assert.equal(event.environment, 'staging');
    assert.equal(event.tags.operation, 'browser.unhandled');
    assert.doesNotMatch(JSON.stringify(event), /canary@example|private-token/);
    const frame = event.exception.values[0].stacktrace.frames.at(-1);
    assert.ok(
      frame?.filename.endsWith(filename),
      'Compiled application frame must survive filtering',
    );
    assert.ok(
      map
        .findEntry(frame.lineno - 1, frame.colno - 1)
        .originalSource?.endsWith('monitoring-fixture.ts'),
      'Minified stack must resolve to original fixture source',
    );
    assert.ok(
      event.debug_meta?.images.length,
      'Debug ID must survive filtering for private map lookup',
    );
  }
  console.log(
    'Browser errors and rejected promises captured; privacy, release and source-map resolution passed. All telemetry intercepted locally.',
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
