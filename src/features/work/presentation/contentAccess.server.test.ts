import { beforeEach, expect, it, vi } from 'vitest';
import { ContentAccessError } from '../domain/contentAccess';
import { checkContentAdministratorRequest } from './contentAccess.server';
const authorize = vi.hoisted(() => vi.fn());
vi.mock('server-only', () => ({}));
vi.mock('../infrastructure/firebaseAuthorization.server', () => ({
  createContentAdministratorVerifier: () => ({ authorize }),
}));
beforeEach(() => {
  vi.clearAllMocks();
});
it('returns authorization success only after server verification, with no identity or token in its response', async () => {
  authorize.mockResolvedValue({ uid: 'private-user-id' });
  const response = await checkContentAdministratorRequest(
    new Request('http://localhost/api/content/access', {
      headers: { Authorization: 'Bearer test-only' },
    }),
  );
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ authorized: true });
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(response.headers.get('vary')).toBe('Authorization');
});
it.each([
  ['unauthenticated', 401],
  ['forbidden', 403],
  ['unavailable', 503],
] as const)('maps %s failures to safe responses', async (code, status) => {
  authorize.mockRejectedValue(new ContentAccessError(code));
  const response = await checkContentAdministratorRequest(
    new Request('http://localhost/api/content/access'),
  );
  expect(response.status).toBe(status);
  expect(await response.text()).not.toMatch(/private-user|Bearer|test-only|stack/i);
});

it('rejects uploads before reading any body or invoking authentication/storage', async () => {
  const { rejectContentUploadRequest } = await import('./contentAccess.server');
  const response = rejectContentUploadRequest();
  expect(response.status).toBe(403);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual({
    error: 'Content uploads are disabled. Use image URL references.',
  });
  expect(authorize).not.toHaveBeenCalled();
});
