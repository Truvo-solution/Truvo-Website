import 'server-only';
import { getPublicEnvironment } from './env';
import { getFirebasePublicConfig, FirebaseConfigurationError } from './firebase';

export function getFirebaseServerConfig(
  source = process.env,
  options = { allowFirestoreEmulator: false },
) {
  const browser = getFirebasePublicConfig(
    options.allowFirestoreEmulator && source.FIRESTORE_EMULATOR_HOST
      ? getPublicEnvironment(source)
      : undefined,
  );
  if (
    (source.VERCEL_ENV === 'preview' || source.VERCEL_ENV === 'development') &&
    browser.environment !== 'development'
  )
    throw new FirebaseConfigurationError(
      'Preview and development deployments must use the development Firebase project.',
    );
  if (source.VERCEL_ENV === 'production' && browser.environment !== 'production')
    throw new FirebaseConfigurationError(
      'Production deployments must use the production Firebase project.',
    );
  if (source.FIREBASE_ENVIRONMENT !== browser.environment)
    throw new FirebaseConfigurationError(
      'FIREBASE_ENVIRONMENT must match NEXT_PUBLIC_FIREBASE_ENVIRONMENT. Preview deployments must use development settings.',
    );
  if (source.FIREBASE_PROJECT_ID !== browser.options.projectId)
    throw new FirebaseConfigurationError(
      'FIREBASE_PROJECT_ID must match the selected browser project. Do not share server identities between environments.',
    );
  if (source.GOOGLE_CLOUD_PROJECT && source.GOOGLE_CLOUD_PROJECT !== source.FIREBASE_PROJECT_ID)
    throw new FirebaseConfigurationError(
      'GOOGLE_CLOUD_PROJECT conflicts with FIREBASE_PROJECT_ID. Correct the runtime project before using Firebase.',
    );
  const emulatorVariables = [
    'FIREBASE_AUTH_EMULATOR_HOST',
    'FIREBASE_DATABASE_EMULATOR_HOST',
    'FIREBASE_STORAGE_EMULATOR_HOST',
  ];
  if (emulatorVariables.some((key) => source[key]))
    throw new FirebaseConfigurationError(
      'Emulator host variables are not supported by this live-project integration. Remove them or use a dedicated emulator test configuration.',
    );
  let firestoreOrigin: string | undefined;
  if (source.FIRESTORE_EMULATOR_HOST) {
    if (
      !options.allowFirestoreEmulator ||
      browser.environment !== 'development' ||
      !source.FIREBASE_PROJECT_ID.startsWith('demo-') ||
      !/^(127\.0\.0\.1|localhost):[1-9][0-9]{0,4}$/.test(source.FIRESTORE_EMULATOR_HOST)
    ) {
      throw new FirebaseConfigurationError(
        'Emulator host variables require a dedicated demo project and explicit emulator integration.',
      );
    }
    firestoreOrigin = `http://${source.FIRESTORE_EMULATOR_HOST}`;
  } else if (source.FIREBASE_PROJECT_ID.startsWith('demo-')) {
    throw new FirebaseConfigurationError(
      'Demo projects must use the loopback Firestore emulator, never live endpoints.',
    );
  }
  return {
    environment: browser.environment,
    projectId: source.FIREBASE_PROJECT_ID,
    ...(firestoreOrigin ? { firestoreOrigin } : {}),
  };
}
