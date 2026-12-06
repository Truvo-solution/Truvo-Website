import { describe, expect, it } from 'vitest';
import { environmentSchema } from '@/shared/config/env';

describe('public configuration', () => {
  it('allows local preview without service credentials', () => {
    expect(
      environmentSchema.parse({
        NEXT_PUBLIC_SITE_URL: '',
        NEXT_PUBLIC_CONTACT_ENDPOINT: ' ',
        NEXT_PUBLIC_BOOKING_URL: '',
        NEXT_PUBLIC_SANITY_PROJECT_ID: '',
        NEXT_PUBLIC_SANITY_DATASET: '',
      }),
    ).toEqual({
      NEXT_PUBLIC_SITE_URL: undefined,
      NEXT_PUBLIC_CONTACT_ENDPOINT: undefined,
      NEXT_PUBLIC_BOOKING_URL: undefined,
      NEXT_PUBLIC_SANITY_PROJECT_ID: undefined,
      NEXT_PUBLIC_SANITY_DATASET: 'production',
    });
  });
  it.each(['not-a-url', 'javascript:alert(1)', 'ftp://example.com'])(
    'rejects unsupported URLs: %s',
    (url) => {
      expect(environmentSchema.safeParse({ NEXT_PUBLIC_SITE_URL: url }).success).toBe(false);
      expect(environmentSchema.safeParse({ NEXT_PUBLIC_CONTACT_ENDPOINT: url }).success).toBe(
        false,
      );
      expect(environmentSchema.safeParse({ NEXT_PUBLIC_BOOKING_URL: url }).success).toBe(false);
    },
  );
  it('accepts HTTPS production and HTTP local endpoints', () => {
    expect(
      environmentSchema.parse({
        NEXT_PUBLIC_SITE_URL: 'https://example.com',
        NEXT_PUBLIC_CONTACT_ENDPOINT: 'http://localhost:8080/form',
        NEXT_PUBLIC_BOOKING_URL: 'https://booking.example.com/15min',
      }),
    ).toBeDefined();
  });
});
