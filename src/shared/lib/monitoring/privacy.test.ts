import { describe, expect, it } from 'vitest';
import type { Event } from '@sentry/core';
import { sanitizeMonitoringEvent } from './privacy';
const config = {
  dsn: 'https://11111111111111111111111111111111@o1.ingest.sentry.io/1',
  release: 'truvo@test',
  environment: 'staging' as const,
  siteOrigin: 'https://truvo.example.com',
};
describe('monitoring data allowlist', () => {
  it('discards user input, messages, breadcrumbs, request data, tokens and source context while retaining map coordinates', () => {
    const secret = 'sensitive-canary@example.com Bearer private-token';
    const event: Event = {
      event_id: 'a'.repeat(32),
      message: secret,
      user: { email: secret, ip_address: '192.0.2.4' },
      request: {
        url: 'https://site.example/?token=secret',
        headers: { authorization: secret },
        data: secret,
      },
      breadcrumbs: [{ message: secret }],
      extra: { body: secret },
      contexts: { private: { value: secret } },
      tags: { unsafe: secret },
      exception: {
        values: [
          {
            type: secret,
            value: secret,
            stacktrace: {
              frames: [
                {
                  filename:
                    'https://truvo.example.com/_next/static/chunks/abcdef1234567890.js?token=private',
                  lineno: 15,
                  colno: 3,
                  function: secret,
                  pre_context: [secret],
                  vars: { token: secret },
                },
                {
                  filename: 'https://other.example/private-person.js',
                  lineno: 1,
                },
              ],
            },
          },
        ],
      },
    };
    const sanitized = sanitizeMonitoringEvent(event, config)!;
    expect(JSON.stringify(sanitized)).not.toMatch(
      /sensitive-canary|private-token|192\.0\.2\.4|token=|private-person|authorization|breadcrumbs|pre_context/,
    );
    expect(sanitized.exception?.values?.[0].stacktrace?.frames).toEqual([
      {
        filename: 'https://truvo.example.com/_next/static/chunks/abcdef1234567890.js',
        lineno: 15,
        colno: 3,
        in_app: true,
      },
    ]);
    expect(sanitized.release).toBe(config.release);
    expect(sanitized.environment).toBe('staging');
    expect(event.message).toBe(secret);
  });
  it('preserves only validated debug IDs and compiled Worker locations for private source-map matching', () => {
    const result = sanitizeMonitoringEvent(
      {
        debug_meta: {
          images: [
            {
              type: 'sourcemap',
              code_file: 'worker.js',
              debug_id: '12345678-1234-4234-8234-123456789012',
            },
          ],
        },
        exception: {
          values: [
            {
              stacktrace: {
                frames: [{ filename: 'worker.js', lineno: 5, colno: 9 }],
              },
            },
          ],
        },
      },
      config,
      'monitoring.controlled-test',
    )!;
    expect(result.debug_meta?.images?.[0]).toMatchObject({
      code_file: 'app:///worker.js',
    });
    expect(result.level).toBe('fatal');
    expect(result.tags?.critical).toBe('true');
    expect(sanitizeMonitoringEvent({ type: 'transaction' }, config)).toBeNull();
  });
});
