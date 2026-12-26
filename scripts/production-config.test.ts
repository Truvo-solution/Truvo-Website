import fs from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import {
  assertProductionEnvironmentPolicy,
  createWorkerSecrets,
  validateProductionBuildEnvironment,
} from './production-config.mjs';

const settings = {
  NEXT_PUBLIC_MONITORING_DSN: 'https://11111111111111111111111111111111@o1.ingest.sentry.io/1',
  NEXT_PUBLIC_MONITORING_RELEASE: 'truvo@' + 'a'.repeat(40),
  NEXT_PUBLIC_MONITORING_ENVIRONMENT: 'production',
  NEXT_PUBLIC_SITE_URL: 'https://truvo-website.example.net',
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'public-widget',
  NEXT_PUBLIC_FIREBASE_ENVIRONMENT: 'production',
  NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID: 'truvo-website-dev',
  NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID: 'truvo-website-production',
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'truvo-website-production',
  NEXT_PUBLIC_FIREBASE_API_KEY: 'public-firebase-key',
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'truvo-website-production.firebaseapp.com',
  NEXT_PUBLIC_FIREBASE_APP_ID: '1:123456:web:abcdef',
  CALCOM_API_KEY: 'private-cal-token',
  CALCOM_EVENT_TYPE_ID: '42',
  TURNSTILE_SECRET_KEY: 'private-challenge-token',
  CONTACT_REDIS_REST_URL: 'https://redis.example.net',
  CONTACT_REDIS_REST_TOKEN: 'private-rate-token',
  CONTACT_SECURITY_SECRET: 'a'.repeat(64),
};
const environment = {
  name: 'production',
  deployment_branch_policy: {
    protected_branches: false,
    custom_branch_policies: true,
  },
};
const policy = { branch_policies: [{ name: 'main', type: 'branch' }] };
const main = {
  protected: true,
  protection: { required_status_checks: { contexts: ['verify'] } },
};

describe('production secret boundaries', () => {
  it('rejects a development Firebase build or incomplete production settings', () => {
    expect(() =>
      validateProductionBuildEnvironment({
        ...settings,
        NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'truvo-website-dev',
      }),
    ).toThrow('project mapping');
    expect(() =>
      validateProductionBuildEnvironment({
        ...settings,
        NEXT_PUBLIC_FIREBASE_APP_ID: '',
      }),
    ).toThrow('NEXT_PUBLIC_FIREBASE_APP_ID');
  });
  it.each([
    'http://site.example.net',
    'https://example.com',
    'https://user:password@site.example.net',
    'https://site.example.net/subpath',
  ])('rejects an unsafe or placeholder site origin %s', (url) => {
    expect(() =>
      validateProductionBuildEnvironment({
        ...settings,
        NEXT_PUBLIC_SITE_URL: url,
      }),
    ).toThrow('HTTPS origin');
  });
  it('includes only explicitly permitted runtime bindings and never deployment credentials', () => {
    const result = createWorkerSecrets({
      ...settings,
      CLOUDFLARE_API_TOKEN: 'deployment-only',
      GITHUB_TOKEN: 'github-only',
      FIREBASE_PRIVATE_KEY: 'not-supported',
    });
    expect(result.CALCOM_API_KEY).toBe(settings.CALCOM_API_KEY);
    expect(result.CONTACT_CLIENT_IP_HEADER).toBe('CF-Connecting-IP');
    expect(result.FIREBASE_PROJECT_ID).toBe('truvo-website-production');
    expect(result).not.toHaveProperty('CLOUDFLARE_API_TOKEN');
    expect(result).not.toHaveProperty('GITHUB_TOKEN');
    expect(result).not.toHaveProperty('FIREBASE_PRIVATE_KEY');
  });
  it('names missing secrets without including supplied values in diagnostics', () => {
    expect(() => createWorkerSecrets({ ...settings, CALCOM_API_KEY: '' })).toThrow(
      'CALCOM_API_KEY',
    );
    expect(() =>
      createWorkerSecrets({
        ...settings,
        CONTACT_REDIS_REST_URL: 'private-sentinel-value',
      }),
    ).toThrow('CONTACT_REDIS_REST_URL');
    try {
      createWorkerSecrets({
        ...settings,
        CONTACT_REDIS_REST_URL: 'private-sentinel-value',
      });
    } catch (error) {
      expect(String(error)).not.toContain('private-sentinel-value');
    }
  });
  it('does not deploy weak receipt secrets or partially configured delivery receivers', () => {
    expect(() => createWorkerSecrets({ ...settings, CONTACT_SECURITY_SECRET: 'short' })).toThrow(
      '32 characters',
    );
    expect(() =>
      createWorkerSecrets({
        ...settings,
        CONTACT_DELIVERY_URL: 'https://crm.example.net',
      }),
    ).toThrow('together');
  });
  it('requires a pre-existing environment restricted to protected main with verify required', () => {
    expect(() => assertProductionEnvironmentPolicy(environment, policy, main)).not.toThrow();
    const rules = [
      {
        type: 'required_status_checks',
        parameters: { required_status_checks: [{ context: 'verify' }] },
      },
    ];
    expect(() =>
      assertProductionEnvironmentPolicy(environment, policy, { protected: true }, rules),
    ).not.toThrow();
    expect(() => assertProductionEnvironmentPolicy({}, policy, main)).toThrow('administrator');
    expect(() =>
      assertProductionEnvironmentPolicy(
        environment,
        { branch_policies: [{ name: '*', type: 'branch' }] },
        main,
      ),
    ).toThrow('only the main');
    expect(() =>
      assertProductionEnvironmentPolicy(
        environment,
        { branch_policies: [{ name: 'main', type: 'tag' }] },
        main,
      ),
    ).toThrow('only the main');
    expect(() =>
      assertProductionEnvironmentPolicy(environment, policy, {
        protected: false,
      }),
    ).toThrow('verify check');
    expect(() =>
      assertProductionEnvironmentPolicy(environment, policy, {
        protected: true,
      }),
    ).toThrow('verify check');
  });
});

describe('production workflow', () => {
  const workflow = parse(fs.readFileSync('.github/workflows/deploy-cloudflare.yml', 'utf8'));
  it('is manually triggered, main-only, and verifies code before requesting production access', () => {
    expect(Object.keys(workflow.on)).toEqual(['workflow_dispatch']);
    expect(workflow.jobs.verify.if).toContain("github.ref == 'refs/heads/main'");
    expect(workflow.jobs.verify.uses).toBe('./.github/workflows/ci.yml');
    expect(workflow.jobs.protection.needs).toBe('verify');
    expect(workflow.jobs.deploy.needs).toBe('protection');
    expect(workflow.jobs.deploy.environment).toBe('production');
    expect(workflow.permissions).toEqual({ contents: 'read' });
  });
  it('makes private runtime/deployment secrets available only in the deployment step', () => {
    const deploy = workflow.jobs.deploy;
    const privateKeys = [
      'SENTRY_AUTH_TOKEN',
      'CLOUDFLARE_API_TOKEN',
      'CALCOM_API_KEY',
      'TURNSTILE_SECRET_KEY',
      'CONTACT_REDIS_REST_TOKEN',
      'CONTACT_SECURITY_SECRET',
    ];
    for (const key of privateKeys) {
      expect(deploy.env).not.toHaveProperty(key);
      const consumers = deploy.steps.filter(
        (step: { env?: Record<string, string>; run?: string }) => step.env?.[key],
      );
      expect(consumers).toHaveLength(1);
      expect(consumers[0].run).toBe('npm run deploy:cloudflare');
    }
    expect(JSON.stringify(workflow.jobs.verify)).not.toContain('secrets.');
    expect(JSON.stringify(workflow.jobs.protection)).not.toContain('secrets.');
  });
});
