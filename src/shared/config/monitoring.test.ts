import { beforeEach, expect, it, vi } from 'vitest';
import { getMonitoringConfig } from './monitoring';
const state = vi.hoisted(() => ({ values: {} as Record<string, string> }));
vi.mock('./env', () => ({ getPublicEnvironment: () => state.values }));
beforeEach(() => {
  state.values = {};
});
it('is disabled without configuration and rejects partial configuration', () => {
  expect(getMonitoringConfig()).toBeUndefined();
  state.values.NEXT_PUBLIC_MONITORING_ENVIRONMENT = 'production';
  expect(() => getMonitoringConfig()).toThrow('NEXT_PUBLIC_MONITORING_DSN');
});
it('requires a safe public SaaS DSN and immutable production release', () => {
  state.values = {
    NEXT_PUBLIC_MONITORING_DSN: 'https://11111111111111111111111111111111@o1.ingest.sentry.io/1',
    NEXT_PUBLIC_MONITORING_RELEASE: 'truvo@' + 'a'.repeat(40),
    NEXT_PUBLIC_MONITORING_ENVIRONMENT: 'production',
    NEXT_PUBLIC_SITE_URL: 'https://truvo.example.com',
  };
  expect(getMonitoringConfig()?.environment).toBe('production');
  state.values.NEXT_PUBLIC_MONITORING_RELEASE = 'latest';
  expect(() => getMonitoringConfig()).toThrow('commit SHA');
  state.values.NEXT_PUBLIC_MONITORING_DSN = 'https://private@example.com/1';
  expect(() => getMonitoringConfig()).toThrow('public DSN');
});
