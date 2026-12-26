import { z } from 'zod';
import { getPublicEnvironment } from './env';

export class FirebaseConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FirebaseConfigurationError';
  }
}
const projectId = z.string().regex(/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/);
const schema = z.object({
  NEXT_PUBLIC_FIREBASE_ENVIRONMENT: z.enum(['development', 'production']),
  NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID: projectId,
  NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID: projectId,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: projectId,
  NEXT_PUBLIC_FIREBASE_API_KEY: z
    .string()
    .min(1)
    .max(200)
    .refine((value) => !/PRIVATE KEY|[{}\r\n]/.test(value)),
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: z.string().regex(/^[a-z0-9][a-z0-9.-]+[a-z0-9]$/i),
  NEXT_PUBLIC_FIREBASE_APP_ID: z.string().regex(/^1:\d+:web:[a-zA-Z0-9]+$/),
});
export function getFirebasePublicConfig(source = getPublicEnvironment()) {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const names = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0])))];
    // Only variable names appear in diagnostics; never serialize supplied config or Zod errors.
    throw new FirebaseConfigurationError(
      `Firebase configuration is missing or invalid: ${names.join(', ')}. Copy the selected web app settings from Firebase Project settings; see docs/FIREBASE.md.`,
    );
  }
  const values = parsed.data;
  if (
    process.env.NODE_ENV === 'development' &&
    values.NEXT_PUBLIC_FIREBASE_ENVIRONMENT !== 'development'
  )
    throw new FirebaseConfigurationError(
      'Local development must use the development Firebase project.',
    );
  if (
    values.NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID ===
    values.NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID
  )
    throw new FirebaseConfigurationError(
      'Firebase development and production project IDs must be different. Create two separate Firebase projects.',
    );
  const expected =
    values.NEXT_PUBLIC_FIREBASE_ENVIRONMENT === 'production'
      ? values.NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID
      : values.NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID;
  if (values.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== expected)
    throw new FirebaseConfigurationError(
      'NEXT_PUBLIC_FIREBASE_PROJECT_ID does not match the selected Firebase environment. Use its web app configuration and rebuild.',
    );
  return {
    environment: values.NEXT_PUBLIC_FIREBASE_ENVIRONMENT,
    options: {
      projectId: values.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      apiKey: values.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: values.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      appId: values.NEXT_PUBLIC_FIREBASE_APP_ID,
    },
  };
}
