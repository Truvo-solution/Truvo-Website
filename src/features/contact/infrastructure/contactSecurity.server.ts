import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { getContactSecurityEnv } from '@/shared/config/contactSecurityEnv';
import { getPublicEnvironment } from '@/shared/config/env';

export class ContactRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}
const localSecret = randomBytes(32).toString('hex');
const localLimits = new Map<string, { count: number; expires: number }>();
const WINDOW_SECONDS = 600;
export const MAX_BODY_BYTES = 16 * 1024;
const RATE_SCRIPT = `local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return {n,redis.call('TTL',KEYS[1])}`;

function securitySecret() {
  const value = getContactSecurityEnv().CONTACT_SECURITY_SECRET;
  if (process.env.NODE_ENV === 'production' && (!value || value.length < 32)) {
    throw new ContactRequestError(
      503,
      'Enquiries are temporarily unavailable. Please try again later.',
    );
  }
  return value || localSecret;
}
function digest(value: string) {
  return createHmac('sha256', securitySecret()).update(value).digest('hex');
}

async function limit(key: string, maximum: number) {
  const config = getContactSecurityEnv();
  if (config.CONTACT_REDIS_REST_URL && config.CONTACT_REDIS_REST_TOKEN) {
    try {
      const response = await fetch(config.CONTACT_REDIS_REST_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.CONTACT_REDIS_REST_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          'EVAL',
          RATE_SCRIPT,
          '1',
          `contact:rate:${key}`,
          String(WINDOW_SECONDS),
        ]),
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) throw new Error('Rate service unavailable');
      const { result } = (await response.json()) as { result?: [number, number] };
      if (
        !Array.isArray(result) ||
        !Number.isInteger(result[0]) ||
        !Number.isInteger(result[1]) ||
        result[0] < 1 ||
        result[1] < 0 ||
        result[1] > WINDOW_SECONDS
      )
        throw new Error('Invalid rate result');
      if (result[0] > maximum)
        throw new ContactRequestError(
          429,
          'Too many requests. Please wait before trying again.',
          Math.max(1, result[1]),
        );
      return;
    } catch (error) {
      if (error instanceof ContactRequestError) throw error;
      throw new ContactRequestError(
        503,
        'Enquiries are temporarily unavailable. Please try again later.',
      );
    }
  }
  if (process.env.NODE_ENV === 'production')
    throw new ContactRequestError(
      503,
      'Enquiries are temporarily unavailable. Please try again later.',
    );
  const now = Date.now();
  for (const [id, bucket] of localLimits) if (bucket.expires <= now) localLimits.delete(id);
  if (localLimits.size >= 10000) throw new ContactRequestError(503, 'Please try again later.');
  const current = localLimits.get(key) ?? { count: 0, expires: now + WINDOW_SECONDS * 1000 };
  current.count++;
  localLimits.set(key, current);
  if (current.count > maximum)
    throw new ContactRequestError(
      429,
      'Too many requests. Please wait before trying again.',
      Math.ceil((current.expires - now) / 1000),
    );
}

export async function guardContactRequest(request: Request, submission = false) {
  const url = new URL(request.url);
  if (url.search.length > 2048) throw new ContactRequestError(414, 'Request URL is too long.');
  const siteUrl = getPublicEnvironment().NEXT_PUBLIC_SITE_URL;
  if (process.env.NODE_ENV === 'production' && !siteUrl)
    throw new ContactRequestError(
      503,
      'Enquiries are temporarily unavailable. Please try again later.',
    );
  if (request.method !== 'GET') {
    const origin = request.headers.get('origin');
    const expected = siteUrl ? new URL(siteUrl).origin : url.origin;
    if (
      (process.env.NODE_ENV === 'production' && !origin) ||
      (origin && origin !== expected) ||
      request.headers.get('sec-fetch-site') === 'cross-site'
    ) {
      throw new ContactRequestError(403, 'Please submit your enquiry from this website.');
    }
  }
  const config = getContactSecurityEnv();
  // Trust only a header overwritten by the hosting proxy; never pick arbitrary forwarded headers.
  const raw = config.CONTACT_CLIENT_IP_HEADER
    ? request.headers.get(config.CONTACT_CLIENT_IP_HEADER)
    : null;
  const ip = raw?.trim();
  const identity = ip && isIP(ip) ? ip : 'shared';
  await limit(digest(`all:${identity}`), 90);
  if (submission) await limit(digest(`submit:${identity}`), 5);
}

export async function readContactJson(request: Request): Promise<unknown> {
  if (
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json'
  )
    throw new ContactRequestError(415, 'Send application/json.');
  const length = request.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES))
    throw new ContactRequestError(413, 'Your enquiry is too large.');
  if (
    request.headers.get('content-encoding') &&
    request.headers.get('content-encoding') !== 'identity'
  )
    throw new ContactRequestError(415, 'Compressed requests are not supported.');
  const reader = request.body?.getReader();
  if (!reader) throw new ContactRequestError(400, 'Please provide your enquiry.');
  const chunks: Uint8Array[] = [];
  let total = 0;
  let timedOut = false;
  const deadline = setTimeout(() => {
    timedOut = true;
    void reader.cancel().catch(() => {});
  }, 10000);
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => {});
        throw new ContactRequestError(413, 'Your enquiry is too large.');
      }
      chunks.push(value);
    }
    if (timedOut) throw new ContactRequestError(408, 'The request timed out. Please try again.');
    const body = Buffer.concat(chunks);
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body));
  } catch (error) {
    if (error instanceof ContactRequestError) throw error;
    throw new ContactRequestError(400, 'Please check your enquiry and try again.');
  } finally {
    clearTimeout(deadline);
    reader.releaseLock();
  }
}

export async function verifyContactChallenge(token: string, honeypot: string) {
  if (honeypot) throw new ContactRequestError(400, 'Unable to accept this enquiry.');
  const secret = getContactSecurityEnv().TURNSTILE_SECRET_KEY;
  if (!secret && process.env.NODE_ENV !== 'production') return;
  const site = getPublicEnvironment().NEXT_PUBLIC_SITE_URL;
  if (!secret || !site)
    throw new ContactRequestError(
      503,
      'Enquiries are temporarily unavailable. Please try again later.',
    );
  if (!token)
    throw new ContactRequestError(400, 'Please complete the security check and try again.');
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Challenge service unavailable');
    const result = (await response.json()) as {
      success?: boolean;
      hostname?: string;
      action?: string;
    };
    if (
      !result.success ||
      result.hostname !== new URL(site).hostname ||
      result.action !== 'contact'
    )
      throw new ContactRequestError(400, 'Please complete a new security check and try again.');
    await limit(digest('challenge:' + token), 1);
  } catch (error) {
    if (error instanceof ContactRequestError) throw error;
    throw new ContactRequestError(503, 'The security check is unavailable. Please try again.');
  }
}

// Authorize only the exact enquiry/booking returned by this server; never trust retry payloads.
export function issueNotificationReceipt(payload: unknown) {
  const expires = Date.now() + 60 * 60 * 1000;
  return `${expires}.${digest(`${expires}:${JSON.stringify(payload)}`)}`;
}
export function verifyNotificationReceipt(payload: unknown, receipt: string) {
  const [expires, signature] = receipt.split('.');
  if (
    !expires ||
    !signature ||
    !/^\d+$/.test(expires) ||
    Number(expires) < Date.now() ||
    Number(expires) > Date.now() + 60 * 60 * 1000 ||
    !/^[a-f0-9]{64}$/.test(signature)
  )
    throw new ContactRequestError(
      403,
      'This notification retry has expired. Please contact us with your booking reference.',
    );
  const expected = digest(`${expires}:${JSON.stringify(payload)}`);
  if (!timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex')))
    throw new ContactRequestError(403, 'Invalid notification retry.');
}
