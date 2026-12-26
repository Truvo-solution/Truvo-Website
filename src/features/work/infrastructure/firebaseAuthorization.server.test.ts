import { webcrypto } from 'node:crypto';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { generateKeyPair, SignJWT } from 'jose';
import { createContentAdministratorVerifier } from './firebaseAuthorization.server';
vi.mock('server-only', () => ({}));
vi.mock('@/shared/config/firebase.server', () => ({
  getFirebaseServerConfig: () => ({ environment: 'development', projectId: 'truvo-website-dev' }),
}));
vi.mock('@/shared/config/firebase', () => ({
  getFirebasePublicConfig: () => ({ options: { apiKey: 'test-only-web-key' } }),
}));
let keys: Awaited<ReturnType<typeof generateKeyPair>>;
beforeAll(async () => {
  vi.stubGlobal('crypto', webcrypto);
  keys = await generateKeyPair('RS256');
});
beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto);
});
afterEach(() => {
  vi.unstubAllGlobals();
});
async function token(patch: Record<string, unknown> = {}, key = keys.privateKey) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({
    sub: 'administrator',
    aud: 'truvo-website-dev',
    iss: 'https://securetoken.google.com/truvo-website-dev',
    iat: now - 10,
    exp: now + 300,
    auth_time: now - 20,
    firebase: { sign_in_provider: 'password' },
    ...patch,
  })
    .setProtectedHeader({ alg: 'RS256', kid: 'test-only' })
    .sign(key);
}
function backend(account: Record<string, unknown> = {}, active = true) {
  const fetcher = vi.fn<typeof fetch>().mockImplementation(async (input) =>
    String(input).includes('identitytoolkit.googleapis.com')
      ? Response.json({
          users: [{ localId: 'administrator', validSince: '0', disabled: false, ...account }],
        })
      : Response.json({ fields: { active: { booleanValue: active } } }),
  );
  return {
    fetcher,
    verifier: createContentAdministratorVerifier({
      resolveKey: async () => keys.publicKey,
      fetcher,
    }),
  };
}
describe('independent Firebase server authorization', () => {
  it('rejects missing, malformed and oversized credentials before making requests', async () => {
    const { verifier, fetcher } = backend();
    for (const authorization of [null, 'Basic secret', 'Bearer fake', 'Bearer ' + 'x'.repeat(9000)])
      await expect(verifier.authorize(authorization)).rejects.toMatchObject({
        code: 'unauthenticated',
      });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('verifies a real signature and checks current account and allowlist instead of trusting client roles', async () => {
    const { verifier, fetcher } = backend();
    const credential = await token({ admin: true });
    expect(await verifier.authorize(`Bearer ${credential}`)).toEqual({ uid: 'administrator' });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher.mock.calls[1][0]).toContain('/projectMaintainers/administrator');
    expect(fetcher.mock.calls[1][1]).toMatchObject({
      cache: 'no-store',
      headers: { Authorization: `Bearer ${credential}` },
    });
  });
  it('rejects invalid signatures before account or allowlist requests', async () => {
    const other = await generateKeyPair('RS256');
    const { verifier, fetcher } = backend();
    await expect(
      verifier.authorize(`Bearer ${await token({}, other.privateKey)}`),
    ).rejects.toMatchObject({ code: 'unauthenticated' });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([
    { aud: 'another-project' },
    { aud: ['truvo-website-dev'] },
    { firebase: { sign_in_provider: 'password', tenant: 'another-tenant' } },
    { iss: 'https://attacker.example' },
    { exp: 1 },
    { auth_time: 9999999999 },
    { sub: '../administrator' },
    { firebase: { sign_in_provider: 'anonymous' } },
    { firebase: {} },
  ])('rejects foreign, expired or invalid sessions: %j', async (claims) => {
    const { verifier, fetcher } = backend();
    await expect(verifier.authorize(`Bearer ${await token(claims)}`)).rejects.toMatchObject({
      code: 'unauthenticated',
    });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([
    { disabled: true },
    { localId: 'different-user' },
    { validSince: '9999999999' },
    { validSince: undefined },
  ])('rejects disabled, mismatched or revoked accounts: %j', async (account) => {
    const { verifier } = backend(account);
    await expect(verifier.authorize(`Bearer ${await token()}`)).rejects.toMatchObject({
      code: 'unauthenticated',
    });
  });
  it('checks role revocation again for every server operation', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockImplementation(async (input) =>
        String(input).includes('identitytoolkit')
          ? Response.json({ users: [{ localId: 'administrator', validSince: '0' }] })
          : new Response('', { status: 404 }),
      );
    const verifier = createContentAdministratorVerifier({
      resolveKey: async () => keys.publicKey,
      fetcher,
    });
    await expect(
      verifier.authorize(`Bearer ${await token({ admin: true })}`),
    ).rejects.toMatchObject({ code: 'forbidden' });
    const { verifier: inactive } = backend({}, false);
    await expect(inactive.authorize(`Bearer ${await token()}`)).rejects.toMatchObject({
      code: 'forbidden',
    });
  });
  it('fails closed when Google or Firebase is unavailable', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new Error('private upstream diagnostics'));
    const verifier = createContentAdministratorVerifier({
      resolveKey: async () => keys.publicKey,
      fetcher,
    });
    await expect(verifier.authorize(`Bearer ${await token()}`)).rejects.toMatchObject({
      code: 'unavailable',
    });
    const unavailableKeys = createContentAdministratorVerifier({
      resolveKey: async () => {
        throw new Error('key service unavailable');
      },
      fetcher,
    });
    await expect(unavailableKeys.authorize(`Bearer ${await token()}`)).rejects.toMatchObject({
      code: 'unavailable',
    });
  });
});

it('does not cache a successful administrator decision after allowlist revocation', async () => {
  let active = true;
  const fetcher = vi
    .fn<typeof fetch>()
    .mockImplementation(async (input) =>
      String(input).includes('identitytoolkit')
        ? Response.json({ users: [{ localId: 'administrator', validSince: '0' }] })
        : Response.json({ fields: { active: { booleanValue: active } } }),
    );
  const verifier = createContentAdministratorVerifier({
    resolveKey: async () => keys.publicKey,
    fetcher,
  });
  const bearer = `Bearer ${await token()}`;
  await expect(verifier.authorize(bearer)).resolves.toEqual({ uid: 'administrator' });
  active = false;
  await expect(verifier.authorize(bearer)).rejects.toMatchObject({ code: 'forbidden' });
  expect(fetcher).toHaveBeenCalledTimes(4);
});
