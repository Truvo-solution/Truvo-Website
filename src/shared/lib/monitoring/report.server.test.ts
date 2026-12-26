import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { reportServerFailure } from './report.server';
const configuration = vi.hoisted(() => ({
  value: {
    dsn: 'https://11111111111111111111111111111111@o1.ingest.sentry.io/1',
    release: 'truvo@test',
    environment: 'staging',
    siteOrigin: 'https://truvo.example.com',
  } as Record<string, string> | undefined,
}));
vi.mock('server-only', () => ({}));
vi.mock('@/shared/config/monitoring', () => ({
  getMonitoringConfig: () => configuration.value,
}));
beforeEach(() => {
  configuration.value = {
    dsn: 'https://11111111111111111111111111111111@o1.ingest.sentry.io/1',
    release: 'truvo@test',
    environment: 'staging',
    siteOrigin: 'https://truvo.example.com',
  };
});
afterEach(() => vi.unstubAllGlobals());
it('uses a private, scrubbed Sentry envelope and confirms only HTTP ingestion acceptance', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response('', { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  vi.stubGlobal('_sentryDebugIds', {
    'Error\n at register (worker.js:1:8)': '12345678-1234-4234-8234-123456789012',
  });
  const error = new Error('private@example.com token=secret');
  error.stack = 'Error: private@example.com\n at action (worker.js:15:8)';
  const receipt = await reportServerFailure('monitoring.controlled-test', error, true);
  expect(receipt?.accepted).toBe(true);
  expect(receipt?.eventId).toMatch(/^[a-f0-9]{32}$/);
  expect(fetcher.mock.calls[0][1].body).not.toMatch(/private@example|token=secret/);
  expect(fetcher.mock.calls[0][1].body).toContain('app:///worker.js');
  expect(fetcher.mock.calls[0][1].body).toContain('12345678-1234-4234-8234-123456789012');
  expect(fetcher.mock.calls[0][1].cache).toBe('no-store');
});
it('does not claim acceptance when telemetry is rejected, unavailable or disabled', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 429 })));
  expect(
    (await reportServerFailure('monitoring.controlled-test', new Error('test'), true))?.accepted,
  ).toBe(false);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('private diagnostics')));
  expect(
    await reportServerFailure('monitoring.controlled-test', new Error('test'), true),
  ).toBeUndefined();
  configuration.value = undefined;
  expect(
    await reportServerFailure('monitoring.controlled-test', new Error('test'), true),
  ).toBeUndefined();
});
