import { z } from 'zod';

const optional = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
  z.string().trim().min(1).optional(),
);
const https = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
  z
    .url({ protocol: /^https$/ })
    .refine((value) => {
      const url = new URL(value);
      return !url.username && !url.password && !url.search && !url.hash;
    })
    .optional(),
);

export function getContactSecurityEnv(source = process.env) {
  return z
    .object({
      CONTACT_REDIS_REST_URL: https,
      CONTACT_REDIS_REST_TOKEN: optional,
      CONTACT_SECURITY_SECRET: optional,
      CONTACT_CLIENT_IP_HEADER: optional,
      TURNSTILE_SECRET_KEY: optional,
      CONTACT_DELIVERY_URL: https,
      CONTACT_DELIVERY_TOKEN: optional,
      CONTACT_RECIPIENT: z.preprocess((value) => value || undefined, z.email().optional()),
    })
    .parse({
      CONTACT_REDIS_REST_URL: source.CONTACT_REDIS_REST_URL,
      CONTACT_REDIS_REST_TOKEN: source.CONTACT_REDIS_REST_TOKEN,
      CONTACT_SECURITY_SECRET: source.CONTACT_SECURITY_SECRET,
      CONTACT_CLIENT_IP_HEADER: source.CONTACT_CLIENT_IP_HEADER,
      TURNSTILE_SECRET_KEY: source.TURNSTILE_SECRET_KEY,
      CONTACT_DELIVERY_URL: source.CONTACT_DELIVERY_URL,
      CONTACT_DELIVERY_TOKEN: source.CONTACT_DELIVERY_TOKEN,
      CONTACT_RECIPIENT: source.CONTACT_RECIPIENT,
    });
}
