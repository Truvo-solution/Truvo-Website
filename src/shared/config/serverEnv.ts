import { z } from 'zod';

const optionalNonEmpty = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
  z.string().trim().min(1).optional(),
);

const optionalPositiveInt = z.preprocess((value) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : value;
  }
  return undefined;
}, z.number().int().positive().optional());

const optionalHttpUrl = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
  z.url({ protocol: /^https?$/ }).optional(),
);

export const serverBookingEnvSchema = z.object({
  CALCOM_API_KEY: optionalNonEmpty,
  CALCOM_EVENT_TYPE_ID: optionalPositiveInt,
  CALCOM_USERNAME: optionalNonEmpty,
  CALCOM_EVENT_SLUG: z.preprocess(
    (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
    z.string().trim().min(1).default('15min'),
  ),
  CALCOM_TIME_ZONE: z.preprocess(
    (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
    z.string().trim().min(1).default('Asia/Colombo'),
  ),
  NEXT_PUBLIC_CONTACT_ENDPOINT: optionalHttpUrl,
});

export type ServerBookingEnv = z.infer<typeof serverBookingEnvSchema>;

export function getServerBookingEnv(
  source: Record<string, string | undefined> = process.env,
): ServerBookingEnv {
  return serverBookingEnvSchema.parse({
    CALCOM_API_KEY: source.CALCOM_API_KEY,
    CALCOM_EVENT_TYPE_ID: source.CALCOM_EVENT_TYPE_ID,
    CALCOM_USERNAME: source.CALCOM_USERNAME,
    CALCOM_EVENT_SLUG: source.CALCOM_EVENT_SLUG,
    CALCOM_TIME_ZONE: source.CALCOM_TIME_ZONE,
    NEXT_PUBLIC_CONTACT_ENDPOINT: source.NEXT_PUBLIC_CONTACT_ENDPOINT,
  });
}
