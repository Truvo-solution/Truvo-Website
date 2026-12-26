import { afterEach, expect, it, vi } from 'vitest';
import { verifyContentAdministrator } from './contentAccess.client';
afterEach(() => vi.unstubAllGlobals());
it('sends the ID token only in the same-origin authorization header and requires accepted server authorization', async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ authorized: true }));
  vi.stubGlobal('fetch', fetcher);
  await expect(verifyContentAdministrator('test-only-credential')).resolves.toBeUndefined();
  expect(fetcher.mock.calls[0][0]).toBe('/api/content/access');
  expect(fetcher.mock.calls[0][1]).toMatchObject({
    cache: 'no-store',
    credentials: 'omit',
    headers: { Authorization: 'Bearer test-only-credential' },
  });
});
it.each([
  new Response('private upstream data', { status: 403 }),
  Response.json({ authorized: false }),
  Response.json({}),
])('does not trust rejected or malformed authorization responses', async (response) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
  await expect(verifyContentAdministrator('test-only-credential')).rejects.toThrow(
    'could not authorize',
  );
});
