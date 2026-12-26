'use client';

import { getApps, initializeApp } from 'firebase/app';
import { FirebaseConfigurationError, getFirebasePublicConfig } from '@/shared/config/firebase';

/** Call from a browser effect/event; importing this module performs no initialization. */
export function getFirebaseBrowserApp() {
  if (typeof window === 'undefined')
    throw new FirebaseConfigurationError(
      'Firebase browser initialization requires a browser. Use admin.server.ts from server infrastructure.',
    );
  const { environment, options } = getFirebasePublicConfig();
  const name = `truvo-${environment}-browser`;
  const existing = getApps().find((app) => app.name === name);
  if (existing) {
    if (
      existing.options.projectId !== options.projectId ||
      existing.options.appId !== options.appId ||
      existing.options.apiKey !== options.apiKey ||
      existing.options.authDomain !== options.authDomain
    )
      throw new FirebaseConfigurationError(
        'Cached Firebase browser configuration changed. Reload the page after rebuilding with the correct environment.',
      );
    return existing;
  }
  try {
    return initializeApp(options, name);
  } catch {
    throw new FirebaseConfigurationError(
      'Firebase browser initialization failed. Verify the selected web app settings and rebuild; see docs/FIREBASE.md.',
    );
  }
}
