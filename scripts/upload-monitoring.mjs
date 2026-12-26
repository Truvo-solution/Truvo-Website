import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { filesIn, monitoringCommand } from './prepare-monitoring.mjs';
export async function uploadMonitoringArtifacts(source = process.env) {
  if (!source.NEXT_PUBLIC_MONITORING_DSN) return;
  if (
    !source.SENTRY_AUTH_TOKEN ||
    !/^[a-z0-9_-]+$/i.test(source.SENTRY_ORG || '') ||
    !/^[a-z0-9_-]+$/i.test(source.SENTRY_PROJECT || '')
  )
    throw new Error(
      'Configure protected SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT before deployment.',
    );
  const manifest = JSON.parse(await readFile('.monitoring/manifest.json', 'utf8'));
  if (
    manifest.release !== source.NEXT_PUBLIC_MONITORING_RELEASE ||
    manifest.environment !== source.NEXT_PUBLIC_MONITORING_ENVIRONMENT ||
    manifest.dsn !== source.NEXT_PUBLIC_MONITORING_DSN
  )
    throw new Error(
      'Monitoring build and deployment configuration differ. Rebuild before deploying.',
    );
  if ((await filesIn('.open-next/assets')).some((file) => file.endsWith('.map')))
    throw new Error('Public source maps must be removed before deployment.');
  const workerPath = path.resolve('.monitoring/worker/worker.js');
  const hash = () =>
    readFile(workerPath).then((bytes) => createHash('sha256').update(bytes).digest('hex'));
  if ((await hash()) !== manifest.workerHash)
    throw new Error('Prepared Worker changed after source-map preparation.');
  for (const [directory, prefix] of [
    ['browser', '~/_next/static'],
    ['server', 'app:///.next/server'],
    ['worker', 'app:///'],
  ])
    monitoringCommand(
      [
        'sourcemap',
        'upload',
        '--release',
        manifest.release,
        '--url-prefix',
        prefix,
        path.resolve('.monitoring', directory),
      ],
      source,
    );
  if ((await hash()) !== manifest.workerHash)
    throw new Error(
      'Source-map upload changed the prepared Worker; refusing a mismatched deployment.',
    );
}
