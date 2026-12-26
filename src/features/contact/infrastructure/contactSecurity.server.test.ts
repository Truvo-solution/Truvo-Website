import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  guardContactRequest,
  readContactJson,
  verifyContactChallenge,
  issueNotificationReceipt,
  verifyNotificationReceipt,
} from './contactSecurity.server';

beforeEach(() => {
  vi.stubEnv('CONTACT_REDIS_REST_URL', '');
  vi.stubEnv('CONTACT_REDIS_REST_TOKEN', '');
  vi.stubEnv('CONTACT_SECURITY_SECRET', 'a'.repeat(32));
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com');
  vi.stubEnv('CONTACT_CLIENT_IP_HEADER', 'x-real-ip');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function request(body: string, headers = {}) {
  return new Request('https://example.com/api/booking/submit', {
    method: 'POST',
    headers: { origin: 'https://example.com', 'content-type': 'application/json', ...headers },
    body,
  });
}

describe('contact request boundary', () => {
  it('enforces actual streamed bytes even when content-length is absent or false', async () => {
    await expect(
      readContactJson(
        request(JSON.stringify({ message: 'x'.repeat(17000) }), { 'content-length': '1' }),
      ),
    ).rejects.toMatchObject({ status: 413 });
    await expect(
      readContactJson(request('{}', { 'content-length': '17000' })),
    ).rejects.toMatchObject({ status: 413 });
  });
  it('rejects invalid JSON and wrong or compressed media', async () => {
    await expect(readContactJson(request('{'))).rejects.toMatchObject({ status: 400 });
    await expect(
      readContactJson(request('{}', { 'content-type': 'text/plain' })),
    ).rejects.toMatchObject({ status: 415 });
    await expect(
      readContactJson(request('{}', { 'content-encoding': 'gzip' })),
    ).rejects.toMatchObject({ status: 415 });
  });
  it('rejects cross-origin submissions before calling any services', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await expect(
      guardContactRequest(request('{}', { origin: 'https://attacker.example' }), true),
    ).rejects.toMatchObject({ status: 403 });
    expect(fetch).not.toHaveBeenCalled();
  });
  it('fails closed in production when shared rate limiting is unconfigured', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await expect(guardContactRequest(request('{}'), true)).rejects.toMatchObject({ status: 503 });
  });
  it('uses atomic Redis limits, returns retry time and stores no raw address', async () => {
    vi.stubEnv('CONTACT_REDIS_REST_URL', 'https://redis.example.com');
    vi.stubEnv('CONTACT_REDIS_REST_TOKEN', 'test-token');
    const fetch = vi.fn().mockImplementation(async () => Response.json({ result: [6, 120] }));
    vi.stubGlobal('fetch', fetch);
    // One read bucket then the lower submission bucket.
    await expect(
      guardContactRequest(request('{}', { 'x-real-ip': '192.0.2.1' }), true),
    ).rejects.toMatchObject({ status: 429, retryAfter: 120 });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls.map((call) => call[1].body).join('')).not.toContain('192.0.2.1');
    expect(JSON.parse(fetch.mock.calls[0][1].body)[0]).toBe('EVAL');
  });
  it('fails closed when the shared rate service fails', async () => {
    vi.stubEnv('CONTACT_REDIS_REST_URL', 'https://redis.example.com');
    vi.stubEnv('CONTACT_REDIS_REST_TOKEN', 'test-token');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('private provider response')));
    await expect(guardContactRequest(request('{}'))).rejects.toMatchObject({ status: 503 });
  });
  it('rejects bot traps and requires a challenge in production', async () => {
    await expect(verifyContactChallenge('', 'spam')).rejects.toMatchObject({ status: 400 });
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('TURNSTILE_SECRET_KEY', '');
    await expect(verifyContactChallenge('', '')).rejects.toMatchObject({ status: 503 });
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-secret');
    await expect(verifyContactChallenge('', '')).rejects.toMatchObject({ status: 400 });
  });
  it.each([
    { success: false, hostname: 'example.com', action: 'contact' },
    { success: true, hostname: 'attacker.example', action: 'contact' },
    { success: true, hostname: 'example.com', action: 'login' },
  ])('rejects an invalid challenge result %j', async (result) => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-secret');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(result)));
    await expect(verifyContactChallenge('test-token', '')).rejects.toMatchObject({ status: 400 });
  });
  it('accepts only one use of a verified challenge', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-secret');
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation(async () =>
          Response.json({ success: true, hostname: 'example.com', action: 'contact' }),
        ),
    );
    await verifyContactChallenge('unique-replay-test-token', '');
    await expect(verifyContactChallenge('unique-replay-test-token', '')).rejects.toMatchObject({
      status: 429,
    });
  });
  it('binds a retry receipt to the exact accepted payload and expires it', () => {
    const payload = { enquiry: { email: 'ada@example.com' }, booking: { uid: 'booking-1' } };
    const receipt = issueNotificationReceipt(payload);
    expect(receipt).not.toContain('ada');
    expect(() => verifyNotificationReceipt(payload, receipt)).not.toThrow();
    expect(() =>
      verifyNotificationReceipt({ ...payload, enquiry: { email: 'spam@example.com' } }, receipt),
    ).toThrow('Invalid notification retry');
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 3600001);
    expect(() => verifyNotificationReceipt(payload, receipt)).toThrow('expired');
  });
});
