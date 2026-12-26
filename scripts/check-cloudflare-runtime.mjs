import assert from 'node:assert/strict';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as pause } from 'node:timers/promises';
import { createServer } from 'node:net';

const base = 'http://127.0.0.1:3101';
await new Promise((resolve, reject) => {
  const probe = createServer();
  probe.once('error', () =>
    reject(new Error('Port 3101 must be free for the Worker runtime check.')),
  );
  probe.listen(3101, '127.0.0.1', () => probe.close(resolve));
});
const env = {
  ...process.env,
  CI: 'true',
  WRANGLER_SEND_METRICS: 'false',
  CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
  CLOUDFLARE_INCLUDE_PROCESS_ENV: 'false',
};
for (const key of [
  'CLOUDFLARE_API_TOKEN',
  'GH_TOKEN',
  'CALCOM_API_KEY',
  'TURNSTILE_SECRET_KEY',
  'CONTACT_REDIS_REST_TOKEN',
  'CONTACT_SECURITY_SECRET',
  'CONTACT_DELIVERY_TOKEN',
])
  delete env[key];
const child = spawn(
  process.execPath,
  [
    path.resolve('node_modules/wrangler/bin/wrangler.js'),
    'dev',
    '--local',
    '--ip',
    '127.0.0.1',
    '--port',
    '3101',
  ],
  {
    env,
    stdio: 'ignore',
    windowsHide: true,
    detached: process.platform !== 'win32',
  },
);
let failed = false;
child.on('error', () => {
  failed = true;
});
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (failed || child.exitCode !== null) break;
    try {
      const response = await fetch(`${base}/privacy`, { signal: AbortSignal.timeout(1000) });
      if (response.status === 200 && (await response.text()).includes('Enquiry privacy policy')) {
        ready = true;
        break;
      }
    } catch {
      /* Runtime may still be starting. */
    }
    await pause(500);
  }
  assert(
    ready,
    'Local Cloudflare runtime did not become ready. Check platform/workerd support on an approved Linux/CI runner.',
  );
  const page = await fetch(base, { signal: AbortSignal.timeout(10000) });
  assert.equal(page.status, 200, 'Worker homepage must render.');
  assert((await page.text()).includes('id="main"'), 'Worker must serve the rendered homepage.');
  const asset = await fetch(`${base}/favicon.svg`, { signal: AbortSignal.timeout(10000) });
  assert.equal(asset.status, 200, 'Worker static assets must load.');
  assert(asset.headers.get('content-type')?.includes('image/svg+xml'));
  const api = await fetch(`${base}/api/booking/availability?start=2026-12-01&end=2026-12-10`, {
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(api.status, 503, 'A Worker without private runtime bindings must fail closed.');
  assert.equal(api.headers.get('cache-control'), 'no-store');
  console.log(
    'Cloudflare runtime smoke checks passed: homepage, privacy, assets and protected API. No live provider credentials were supplied.',
  );
} finally {
  if (child.pid) {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
    } else {
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {
        /* Already exited. */
      }
    }
  }
}
