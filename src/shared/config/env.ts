import { z } from 'zod';

const optionalHttpUrl = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
  z.url({ protocol: /^https?$/ }).optional(),
);

const optionalNonEmpty = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
  z.string().trim().min(1).optional(),
);

export const environmentSchema = z.object({
  NEXT_PUBLIC_CONTACT_ENDPOINT: optionalHttpUrl,
  NEXT_PUBLIC_SITE_URL: optionalHttpUrl,
  NEXT_PUBLIC_BOOKING_URL: optionalHttpUrl,
  NEXT_PUBLIC_SANITY_PROJECT_ID: optionalNonEmpty,
  NEXT_PUBLIC_SANITY_DATASET: z.preprocess(
    (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
    z.string().trim().min(1).default('production'),
  ),
});

// Explicit references allow Next.js to inline public values in the browser build.
export const env = environmentSchema.parse({
  NEXT_PUBLIC_CONTACT_ENDPOINT: process.env.NEXT_PUBLIC_CONTACT_ENDPOINT,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_BOOKING_URL: process.env.NEXT_PUBLIC_BOOKING_URL,
  NEXT_PUBLIC_SANITY_PROJECT_ID: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  NEXT_PUBLIC_SANITY_DATASET: process.env.NEXT_PUBLIC_SANITY_DATASET,
});
