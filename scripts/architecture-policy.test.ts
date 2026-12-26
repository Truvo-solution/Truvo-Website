import { describe, expect, it } from 'vitest';
import { checkDependency, checkRuntimeImport } from './architecture-policy.mjs';

describe('architecture boundaries', () => {
  it('requires the shared privacy adapter for monitoring SDK access', () => {
    expect(
      checkRuntimeImport(
        'src/features/work/presentation/Editor.tsx',
        { client: true, serverOnly: false },
        '@sentry/browser',
      ),
    ).not.toBeNull();
    expect(
      checkRuntimeImport(
        'src/shared/lib/monitoring/browser.client.ts',
        { client: true, serverOnly: false },
        '@sentry/browser',
      ),
    ).toBeNull();
  });
  it.each([
    ['src/shared/ui/Button.tsx', 'src/features/contact/domain/types.ts'],
    ['src/features/contact/domain/types.ts', 'src/features/contact/presentation/Form.tsx'],
    ['src/features/contact/application/submit.ts', 'src/features/contact/infrastructure/http.ts'],
    ['src/features/work/presentation/Card.tsx', 'src/features/contact/domain/types.ts'],
    ['src/app/page.tsx', 'src/features/work/presentation/WorkSection.tsx'],
    ['src/features/contact/infrastructure/http.ts', 'src/features/contact/application/state.ts'],
  ])('rejects forbidden dependency %s -> %s', (source, target) => {
    expect(checkDependency(source, target)).not.toBeNull();
  });
  it.each([
    ['src/features/contact/application/submit.ts', 'src/features/contact/domain/ContactGateway.ts'],
    [
      'src/features/contact/infrastructure/http.ts',
      'src/features/contact/domain/ContactGateway.ts',
    ],
    ['src/app/page.tsx', 'src/widgets/homepage/index.ts'],
    ['src/widgets/homepage/presentation/Homepage.tsx', 'src/features/work/index.ts'],
    ['src/features/work/presentation/Card.tsx', 'src/shared/ui/Button.tsx'],
  ])('allows dependency %s -> %s', (source, target) => {
    expect(checkDependency(source, target)).toBeNull();
  });
});

describe('Firebase runtime boundaries', () => {
  it.each([
    ['src/shared/ui/Client.tsx', { client: true, serverOnly: false }, 'firebase-admin/app'],
    ['src/shared/lib/unmarked.ts', { client: false, serverOnly: false }, 'firebase-admin/app'],
    [
      'src/shared/lib/unmarked.server.ts',
      { client: false, serverOnly: false },
      'firebase-admin/auth',
    ],
    [
      'src/shared/ui/Client.tsx',
      { client: true, serverOnly: false },
      '@/shared/lib/firebase/admin.server',
    ],
    ['src/shared/ui/Client.tsx', { client: true, serverOnly: false }, 'server-only'],
    ['src/shared/lib/server.ts', { client: false, serverOnly: true }, 'firebase/app'],
  ])('rejects unsafe runtime dependency %s -> %s', (source, runtime, specifier) => {
    expect(checkRuntimeImport(source, runtime, specifier)).not.toBeNull();
  });
  it.each([
    [
      'src/shared/lib/firebase/admin.server.ts',
      { client: false, serverOnly: true },
      'firebase-admin/app',
    ],
    [
      'src/shared/lib/firebase/browser.client.ts',
      { client: true, serverOnly: false },
      'firebase/app',
    ],
  ])('allows explicit runtime dependency %s', (source, runtime, specifier) => {
    expect(checkRuntimeImport(source, runtime, specifier)).toBeNull();
  });
});
