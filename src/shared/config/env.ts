import { z } from 'zod';

const optionalHttpUrl = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
  z.url({ protocol: /^https?$/ }).optional(),
);

const optionalFirebaseValue = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
  z.string().trim().min(1).optional(),
);

export const environmentSchema = z.object({
  NEXT_PUBLIC_MONITORING_DSN: optionalFirebaseValue,
  NEXT_PUBLIC_MONITORING_RELEASE: optionalFirebaseValue,
  NEXT_PUBLIC_MONITORING_ENVIRONMENT: optionalFirebaseValue,
  NEXT_PUBLIC_FIREBASE_ENVIRONMENT: optionalFirebaseValue,
  NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID: optionalFirebaseValue,
  NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID: optionalFirebaseValue,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: optionalFirebaseValue,
  NEXT_PUBLIC_FIREBASE_API_KEY: optionalFirebaseValue,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: optionalFirebaseValue,
  NEXT_PUBLIC_FIREBASE_APP_ID: optionalFirebaseValue,
  NEXT_PUBLIC_CONTACT_ENDPOINT: optionalHttpUrl,
  NEXT_PUBLIC_SITE_URL: optionalHttpUrl,
  NEXT_PUBLIC_BOOKING_URL: optionalHttpUrl,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.preprocess(
    (value) => value || undefined,
    z.string().trim().min(1).optional(),
  ),
});

// Explicit references allow Next.js to inline public values in the browser build.
export function getPublicEnvironment(source?: Record<string, string | undefined>) {
  const values = {
    NEXT_PUBLIC_MONITORING_DSN: process.env.NEXT_PUBLIC_MONITORING_DSN,
    NEXT_PUBLIC_MONITORING_RELEASE: process.env.NEXT_PUBLIC_MONITORING_RELEASE,
    NEXT_PUBLIC_MONITORING_ENVIRONMENT: process.env.NEXT_PUBLIC_MONITORING_ENVIRONMENT,
    NEXT_PUBLIC_FIREBASE_ENVIRONMENT: process.env.NEXT_PUBLIC_FIREBASE_ENVIRONMENT,
    NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID:
      process.env.NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID:
      process.env.NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    NEXT_PUBLIC_CONTACT_ENDPOINT: process.env.NEXT_PUBLIC_CONTACT_ENDPOINT,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_BOOKING_URL: process.env.NEXT_PUBLIC_BOOKING_URL,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  };
  return environmentSchema.parse(
    source ? Object.fromEntries(Object.keys(values).map((key) => [key, source[key]])) : values,
  );
}

export const env = getPublicEnvironment();
