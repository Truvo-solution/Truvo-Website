/** Names only: values come from the protected GitHub production environment. */
export const PUBLIC_BUILD_KEYS = [
  'NEXT_PUBLIC_MONITORING_DSN',
  'NEXT_PUBLIC_MONITORING_RELEASE',
  'NEXT_PUBLIC_MONITORING_ENVIRONMENT',
  'NEXT_PUBLIC_SITE_URL',
  'NEXT_PUBLIC_TURNSTILE_SITE_KEY',
  'NEXT_PUBLIC_FIREBASE_ENVIRONMENT',
  'NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID',
  'NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID',
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'NEXT_PUBLIC_FIREBASE_API_KEY',
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'NEXT_PUBLIC_FIREBASE_APP_ID',
];

export function validateProductionBuildEnvironment(source) {
  const missing = PUBLIC_BUILD_KEYS.filter((key) => !source[key]?.trim());
  if (missing.length) {
    throw new Error(
      `Missing production settings: ${missing.join(', ')}. See docs/GITHUB-SECRETS.md.`,
    );
  }
  if (
    source.NEXT_PUBLIC_FIREBASE_ENVIRONMENT !== 'production' ||
    source.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== 'truvo-website-production' ||
    source.NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID !== 'truvo-website-production' ||
    source.NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID !== 'truvo-website-dev'
  ) {
    throw new Error(
      'Production Firebase project mapping must use the confirmed development/production projects.',
    );
  }
  if (
    !/^truvo@[a-f0-9]{40}$/.test(source.NEXT_PUBLIC_MONITORING_RELEASE) ||
    source.NEXT_PUBLIC_MONITORING_ENVIRONMENT !== 'production'
  )
    throw new Error(
      'Production monitoring requires the exact Git release and production environment.',
    );
  let monitoringDsn;
  try {
    monitoringDsn = new URL(source.NEXT_PUBLIC_MONITORING_DSN);
  } catch {
    throw new Error('Configure NEXT_PUBLIC_MONITORING_DSN with the Sentry public DSN.');
  }
  if (
    monitoringDsn.protocol !== 'https:' ||
    !/^o\d+\.ingest(?:\.(?:us|de))?\.sentry\.io$/.test(monitoringDsn.hostname) ||
    !/^[a-f0-9]{32}$/.test(monitoringDsn.username) ||
    monitoringDsn.password ||
    monitoringDsn.port ||
    monitoringDsn.search ||
    monitoringDsn.hash ||
    !/^\/\d+$/.test(monitoringDsn.pathname)
  )
    throw new Error('Use the Sentry SaaS public DSN for production monitoring.');
  let site;
  try {
    site = new URL(source.NEXT_PUBLIC_SITE_URL);
  } catch {
    throw new Error('NEXT_PUBLIC_SITE_URL must be the production HTTPS origin.');
  }
  if (
    site.protocol !== 'https:' ||
    site.username ||
    site.password ||
    site.search ||
    site.hash ||
    site.pathname !== '/' ||
    /localhost|example\.(com|org)|<|>/.test(site.hostname)
  ) {
    throw new Error(
      'NEXT_PUBLIC_SITE_URL must be your actual credential-free production HTTPS origin.',
    );
  }
  if (source.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN !== 'truvo-website-production.firebaseapp.com') {
    throw new Error('Use the production Firebase web app auth domain.');
  }
  if (!/^1:\d+:web:[a-zA-Z0-9]+$/.test(source.NEXT_PUBLIC_FIREBASE_APP_ID)) {
    throw new Error('NEXT_PUBLIC_FIREBASE_APP_ID must be a Firebase web app ID.');
  }
}

export function createWorkerSecrets(source) {
  validateProductionBuildEnvironment(source);
  const required = [
    'CALCOM_API_KEY',
    'CALCOM_EVENT_TYPE_ID',
    'TURNSTILE_SECRET_KEY',
    'CONTACT_REDIS_REST_URL',
    'CONTACT_REDIS_REST_TOKEN',
    'CONTACT_SECURITY_SECRET',
  ];
  const missing = required.filter((key) => !source[key]?.trim());
  if (missing.length) {
    throw new Error(`Missing runtime secrets: ${missing.join(', ')}. Values are never logged.`);
  }
  if (!/^\d+$/.test(source.CALCOM_EVENT_TYPE_ID) || Number(source.CALCOM_EVENT_TYPE_ID) < 1) {
    throw new Error('CALCOM_EVENT_TYPE_ID must be a positive integer.');
  }
  if (source.CONTACT_SECURITY_SECRET.trim().length < 32) {
    throw new Error('CONTACT_SECURITY_SECRET must contain at least 32 characters.');
  }
  let redis;
  try {
    redis = new URL(source.CONTACT_REDIS_REST_URL);
  } catch {
    throw new Error('CONTACT_REDIS_REST_URL must be a credential-free HTTPS URL.');
  }
  if (
    redis.protocol !== 'https:' ||
    redis.username ||
    redis.password ||
    redis.search ||
    redis.hash
  ) {
    throw new Error('CONTACT_REDIS_REST_URL must be a credential-free HTTPS URL.');
  }
  const result = Object.fromEntries(
    [...PUBLIC_BUILD_KEYS, ...required].map((key) => [key, source[key]]),
  );
  Object.assign(result, {
    FIREBASE_ENVIRONMENT: 'production',
    FIREBASE_PROJECT_ID: 'truvo-website-production',
    CONTACT_CLIENT_IP_HEADER: 'CF-Connecting-IP',
    CALCOM_EVENT_SLUG: source.CALCOM_EVENT_SLUG || '15min',
    CALCOM_TIME_ZONE: source.CALCOM_TIME_ZONE || 'Asia/Colombo',
  });
  const optional = [
    'CALCOM_USERNAME',
    'CONTACT_DELIVERY_URL',
    'CONTACT_DELIVERY_TOKEN',
    'CONTACT_RECIPIENT',
  ];
  for (const key of optional) {
    if (source[key]?.trim()) result[key] = source[key];
  }
  const delivery = ['CONTACT_DELIVERY_URL', 'CONTACT_DELIVERY_TOKEN', 'CONTACT_RECIPIENT'];
  if (delivery.some((key) => result[key]) && !delivery.every((key) => result[key])) {
    throw new Error('The optional delivery receiver requires URL, token and recipient together.');
  }
  return result;
}

export function assertProductionEnvironmentPolicy(environment, policies, branch, rules = []) {
  const policy = environment.deployment_branch_policy;
  if (
    environment.name !== 'production' ||
    policy?.protected_branches !== false ||
    policy?.custom_branch_policies !== true
  ) {
    throw new Error(
      'An administrator must configure production with selected deployment branches.',
    );
  }
  const branches = policies.branch_policies;
  if (
    !Array.isArray(branches) ||
    branches.length !== 1 ||
    branches[0].name !== 'main' ||
    branches[0].type !== 'branch'
  ) {
    throw new Error('Production must allow only the main branch, with no tag or wildcard policy.');
  }
  const required = branch.protection?.required_status_checks;
  const hasClassicVerify =
    required?.contexts?.includes('verify') ||
    required?.checks?.some((check) => check.context === 'verify');
  const hasRulesetVerify = rules.some(
    (rule) =>
      rule.type === 'required_status_checks' &&
      rule.parameters?.required_status_checks?.some((check) => check.context === 'verify'),
  );
  if (branch.protected !== true || !(hasClassicVerify || hasRulesetVerify)) {
    throw new Error(
      'Protect main and require the verify check before enabling production deployment.',
    );
  }
}
