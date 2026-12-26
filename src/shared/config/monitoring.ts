import { getPublicEnvironment } from './env';
export type MonitoringConfig = {
  dsn: string;
  release: string;
  environment: 'development' | 'staging' | 'production';
  siteOrigin: string;
};
export function getMonitoringConfig(): MonitoringConfig | undefined {
  const values = getPublicEnvironment();
  const dsn = values.NEXT_PUBLIC_MONITORING_DSN;
  if (!dsn && !values.NEXT_PUBLIC_MONITORING_RELEASE && !values.NEXT_PUBLIC_MONITORING_ENVIRONMENT)
    return undefined;
  const release = values.NEXT_PUBLIC_MONITORING_RELEASE;
  const environment = values.NEXT_PUBLIC_MONITORING_ENVIRONMENT;
  const siteOrigin = values.NEXT_PUBLIC_SITE_URL;
  let url: URL;
  try {
    url = new URL(dsn || '');
  } catch {
    throw new Error('Configure NEXT_PUBLIC_MONITORING_DSN with the Sentry SaaS project DSN.');
  }
  if (
    url.protocol !== 'https:' ||
    !/^o\d+\.ingest(?:\.(?:us|de))?\.sentry\.io$/.test(url.hostname) ||
    !/^[a-f0-9]{32}$/.test(url.username) ||
    url.password ||
    url.port ||
    !/^\/\d+$/.test(url.pathname) ||
    url.search ||
    url.hash
  )
    throw new Error('NEXT_PUBLIC_MONITORING_DSN must be a credential-free Sentry public DSN.');
  if (
    !release ||
    !/^[A-Za-z0-9_.@-]{1,100}$/.test(release) ||
    !['development', 'staging', 'production'].includes(environment || '') ||
    !siteOrigin
  )
    throw new Error(
      'Monitoring requires NEXT_PUBLIC_MONITORING_RELEASE, NEXT_PUBLIC_MONITORING_ENVIRONMENT and NEXT_PUBLIC_SITE_URL.',
    );
  if (environment === 'production' && !/^truvo@[a-f0-9]{40}$/.test(release))
    throw new Error('Production monitoring release must be truvo@ followed by the Git commit SHA.');
  return {
    dsn: url.href,
    release,
    environment: environment as MonitoringConfig['environment'],
    siteOrigin: new URL(siteOrigin).origin,
  };
}
