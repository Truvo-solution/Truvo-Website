import { beforeEach, expect, it, vi } from 'vitest';
import { sendControlledMonitoringTest } from './monitoringTest.server';
import { ContentAccessError } from '../domain/contentAccess';
const mocked = vi.hoisted(() => ({ authorize: vi.fn(), report: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('../infrastructure/firebaseAuthorization.server', () => ({
  createContentAdministratorVerifier: () => ({ authorize: mocked.authorize }),
}));
vi.mock('@/shared/config/monitoring', () => ({
  getMonitoringConfig: () => ({ siteOrigin: 'https://truvo.example.com' }),
}));
vi.mock('@/shared/lib/monitoring/report.server', () => ({ reportServerFailure: mocked.report }));
beforeEach(() => {
  vi.clearAllMocks();
  mocked.authorize.mockResolvedValue({ uid: 'admin' });
});
it('requires verified administrator authorization and same-origin confirmation before sending', async () => {
  mocked.authorize.mockRejectedValueOnce(new ContentAccessError('unauthenticated'));
  expect(
    (
      await sendControlledMonitoringTest(
        new Request('https://truvo.example.com/api/test', { method: 'POST' }),
      )
    ).status,
  ).toBe(401);
  expect(
    (
      await sendControlledMonitoringTest(
        new Request('https://truvo.example.com/api/test', {
          method: 'POST',
          headers: { origin: 'https://other.example' },
        }),
      )
    ).status,
  ).toBe(403);
  expect(mocked.report).not.toHaveBeenCalled();
});
it('returns a receipt only after provider acceptance, not a claim of email or symbolication verification', async () => {
  mocked.report.mockResolvedValue({ eventId: 'a'.repeat(32), accepted: true });
  const response = await sendControlledMonitoringTest(
    new Request('https://truvo.example.com/api/test', {
      method: 'POST',
      headers: { origin: 'https://truvo.example.com' },
    }),
  );
  expect(response.status).toBe(202);
  expect(await response.json()).toEqual({ accepted: true, eventId: 'a'.repeat(32) });
  mocked.report.mockResolvedValue(undefined);
  expect(
    (
      await sendControlledMonitoringTest(
        new Request('https://truvo.example.com/api/test', {
          method: 'POST',
          headers: { origin: 'https://truvo.example.com' },
        }),
      )
    ).status,
  ).toBe(503);
});
