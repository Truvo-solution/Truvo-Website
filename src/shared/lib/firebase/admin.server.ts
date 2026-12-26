import 'server-only';
import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { FirebaseConfigurationError } from '@/shared/config/firebase';
import { getFirebaseServerConfig } from '@/shared/config/firebase.server';

/** Node.js runtime only. SDK credentials never cross a client import boundary. */
export function getFirebaseAdminApp() {
  const { environment, projectId } = getFirebaseServerConfig();
  const name = `truvo-${environment}-server`;
  const existing = getApps().find((app) => app.name === name);
  if (existing) {
    if (existing.options.projectId !== projectId)
      throw new FirebaseConfigurationError(
        'Cached Firebase server project changed. Restart the runtime with the correct environment.',
      );
    return existing;
  }
  try {
    return initializeApp({ projectId, credential: applicationDefault() }, name);
  } catch {
    throw new FirebaseConfigurationError(
      'Firebase server initialization failed. Configure Application Default Credentials for the selected project; see docs/FIREBASE.md.',
    );
  }
}

/** Optional deployment preflight. Resolves credentials without reading or writing application data. */
export async function verifyFirebaseAdminCredentials() {
  const app = getFirebaseAdminApp();
  try {
    await app.options.credential!.getAccessToken();
    return { projectId: app.options.projectId, credentialsAvailable: true as const };
  } catch {
    throw new FirebaseConfigurationError(
      'Firebase server credentials are unavailable. Attach the environment-specific runtime identity or configure ADC outside the repository. Never set a NEXT_PUBLIC_ credential. Token discovery does not verify service-level IAM access.',
    );
  }
}
