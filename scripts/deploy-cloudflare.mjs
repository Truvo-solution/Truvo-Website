import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { uploadMonitoringArtifacts } from './upload-monitoring.mjs';
import { monitoringWorkerConfiguration } from './prepare-monitoring.mjs';
import { createWorkerSecrets } from './production-config.mjs';

if (
  process.env.GITHUB_ACTIONS !== 'true' ||
  process.env.GITHUB_EVENT_NAME !== 'workflow_dispatch' ||
  process.env.GITHUB_REF !== 'refs/heads/main' ||
  process.env.GITHUB_REPOSITORY !== 'Truvo-solution/Truvo-Website'
) {
  throw new Error(
    'Production deployment is restricted to the reviewed main-branch GitHub workflow.',
  );
}
if (
  !process.env.CLOUDFLARE_API_TOKEN ||
  !/^[a-f0-9]{32}$/i.test(process.env.CLOUDFLARE_ACCOUNT_ID || '')
) {
  throw new Error(
    'Configure CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in the production GitHub environment.',
  );
}

const values = createWorkerSecrets(process.env);
await uploadMonitoringArtifacts(process.env);
const base = path.resolve(process.env.RUNNER_TEMP || tmpdir());
const directory = await mkdtemp(path.join(base, 'truvo-deploy-'));
if (
  !directory.startsWith(base + path.sep) ||
  !path.basename(directory).startsWith('truvo-deploy-')
) {
  throw new Error('Unexpected runner temporary path.');
}
try {
  const file = path.join(directory, 'worker-secrets.json');
  await writeFile(file, JSON.stringify(values), { mode: 0o600 });
  // Upload code and encrypted bindings together. No shell interpolation or secret arguments.
  const configuration = await monitoringWorkerConfiguration();
  const configFile = path.join(directory, 'wrangler-monitoring.json');
  await writeFile(configFile, JSON.stringify(configuration), { mode: 0o600 });
  const { SENTRY_AUTH_TOKEN: _uploadCredential, ...workerEnvironment } = process.env;
  const result = spawnSync(
    process.execPath,
    [
      path.resolve('node_modules/wrangler/bin/wrangler.js'),
      'deploy',
      '--config',
      configFile,
      '--no-bundle',
      '--secrets-file',
      file,
    ],
    {
      stdio: 'inherit',
      env: {
        ...workerEnvironment,
        CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
        WRANGLER_SEND_METRICS: 'false',
      },
    },
  );
  if (result.error || result.status !== 0) {
    throw new Error('Cloudflare deployment failed. Review the sanitized Wrangler diagnostics.');
  }
} finally {
  await rm(directory, { recursive: true, force: true });
}
