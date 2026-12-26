import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteApp as deleteBrowserApp,
  getApps as getBrowserApps,
  initializeApp as initializeBrowserApp,
} from 'firebase/app';
import { deleteApp as deleteAdminApp, getApps as getAdminApps } from 'firebase-admin/app';
import { getFirebasePublicConfig } from '@/shared/config/firebase';
import { getFirebaseServerConfig } from '@/shared/config/firebase.server';
import { getFirebaseBrowserApp } from './browser.client';
import { getFirebaseAdminApp, verifyFirebaseAdminCredentials } from './admin.server';

vi.mock('server-only', () => ({}));
const credentials = vi.hoisted(() => ({ getAccessToken: vi.fn() }));
vi.mock('firebase-admin/app', async (original) => ({
  ...(await original<typeof import('firebase-admin/app')>()),
  applicationDefault: () => credentials,
}));
const config = {
  NEXT_PUBLIC_FIREBASE_ENVIRONMENT: 'development',
  NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID: 'truvo-example-dev',
  NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID: 'truvo-example-prod',
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'truvo-example-dev',
  NEXT_PUBLIC_FIREBASE_API_KEY: 'public-example-web-key',
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'truvo-example-dev.firebaseapp.com',
  NEXT_PUBLIC_FIREBASE_APP_ID: '1:123456789:web:abcdef123',
};
beforeEach(() => {
  for (const [key, value] of Object.entries(config)) vi.stubEnv(key, value);
  vi.stubEnv('FIREBASE_ENVIRONMENT', 'development');
  vi.stubEnv('FIREBASE_PROJECT_ID', 'truvo-example-dev');
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
  vi.stubEnv('VERCEL_ENV', '');
  for (const key of [
    'FIRESTORE_EMULATOR_HOST',
    'FIREBASE_AUTH_EMULATOR_HOST',
    'FIREBASE_DATABASE_EMULATOR_HOST',
    'FIREBASE_STORAGE_EMULATOR_HOST',
  ])
    vi.stubEnv(key, '');
  credentials.getAccessToken
    .mockReset()
    .mockResolvedValue({ access_token: 'test-not-a-real-token', expires_in: 3600 });
});
afterEach(async () => {
  await Promise.all(getBrowserApps().map(deleteBrowserApp));
  await Promise.all(getAdminApps().map(deleteAdminApp));
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
describe('Firebase environment configuration', () => {
  it('selects the development project without mixing configurations', () => {
    expect(getFirebasePublicConfig()).toMatchObject({
      environment: 'development',
      options: { projectId: 'truvo-example-dev' },
    });
    expect(getFirebaseServerConfig()).toEqual({
      environment: 'development',
      projectId: 'truvo-example-dev',
    });
  });
  it('provides variable-level diagnostics without echoing supplied values', () => {
    expect(() =>
      getFirebasePublicConfig({
        ...config,
        NEXT_PUBLIC_FIREBASE_APP_ID: 'sensitive-invalid-value',
      }),
    ).toThrow('NEXT_PUBLIC_FIREBASE_APP_ID');
    try {
      getFirebasePublicConfig({
        ...config,
        NEXT_PUBLIC_FIREBASE_APP_ID: 'sensitive-invalid-value',
      });
    } catch (error) {
      expect(String(error)).not.toContain('sensitive-invalid-value');
    }
  });
  it('rejects a shared project or active project from the other environment', () => {
    expect(() =>
      getFirebasePublicConfig({
        ...config,
        NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID:
          config.NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID,
      }),
    ).toThrow('must be different');
    expect(() =>
      getFirebasePublicConfig({
        ...config,
        NEXT_PUBLIC_FIREBASE_PROJECT_ID: config.NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID,
      }),
    ).toThrow('does not match');
  });
  it('rejects server/browser project or environment mismatches', () => {
    vi.stubEnv('FIREBASE_PROJECT_ID', 'truvo-example-prod');
    expect(() => getFirebaseServerConfig()).toThrow('FIREBASE_PROJECT_ID must match');
    vi.stubEnv('FIREBASE_PROJECT_ID', 'truvo-example-dev');
    vi.stubEnv('FIREBASE_ENVIRONMENT', 'production');
    expect(() => getFirebaseServerConfig()).toThrow('FIREBASE_ENVIRONMENT must match');
  });
  it('rejects preview-to-production access even though Next.js uses NODE_ENV=production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_ENVIRONMENT', 'production');
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'truvo-example-prod');
    expect(() => getFirebaseServerConfig()).toThrow('Preview and development');
  });
  it('rejects production settings in a local development process', () => {
    vi.stubEnv('NODE_ENV', 'development');
    expect(() =>
      getFirebasePublicConfig({
        ...config,
        NEXT_PUBLIC_FIREBASE_ENVIRONMENT: 'production',
        NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'truvo-example-prod',
      }),
    ).toThrow('Local development');
  });
  it('rejects emulator and runtime project conflicts', () => {
    vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'another-project');
    expect(() => getFirebaseServerConfig()).toThrow('GOOGLE_CLOUD_PROJECT conflicts');
    vi.stubEnv('GOOGLE_CLOUD_PROJECT', '');
    vi.stubEnv('FIRESTORE_EMULATOR_HOST', 'localhost:8080');
    expect(() => getFirebaseServerConfig()).toThrow('Emulator host variables');
  });
});
describe('Firebase initialization', () => {
  it('reuses a real browser SDK app without performing authentication or data requests', () => {
    const app = getFirebaseBrowserApp();
    expect(getFirebaseBrowserApp()).toBe(app);
    expect(getBrowserApps()).toHaveLength(1);
  });
  it('rejects a stale browser app from a different project', () => {
    initializeBrowserApp({ projectId: 'another-project' }, 'truvo-development-browser');
    expect(() => getFirebaseBrowserApp()).toThrow('Cached Firebase browser configuration changed');
  });
  it('rejects browser initialization during server rendering', () => {
    vi.stubGlobal('window', undefined);
    expect(() => getFirebaseBrowserApp()).toThrow('requires a browser');
  });
  it('reuses an Admin app using ADC without fetching tokens during import/initialization', () => {
    const app = getFirebaseAdminApp();
    expect(getFirebaseAdminApp()).toBe(app);
    expect(app.options.projectId).toBe('truvo-example-dev');
    expect(credentials.getAccessToken).not.toHaveBeenCalled();
  });
  it('reports credential discovery failure without revealing private error details', async () => {
    credentials.getAccessToken.mockRejectedValue(new Error('private-key-and-token-value'));
    const log = vi.spyOn(console, 'error');
    await expect(verifyFirebaseAdminCredentials()).rejects.toThrow(
      'Attach the environment-specific runtime identity',
    );
    await expect(verifyFirebaseAdminCredentials()).rejects.not.toThrow(
      'private-key-and-token-value',
    );
    expect(log).not.toHaveBeenCalled();
  });
});
