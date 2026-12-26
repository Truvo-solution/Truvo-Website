import { cp, mkdir, readdir, rm, writeFile, lstat, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';
export async function filesIn(root) {
  const entries = await readdir(root, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map(async (entry) =>
        entry.isDirectory() ? filesIn(path.join(root, entry.name)) : [path.join(root, entry.name)],
      ),
    )
  ).flat();
}
export function monitoringCommand(args, env = process.env) {
  const result = spawnSync(
    process.execPath,
    [path.resolve('node_modules/@sentry/cli/dist/bin.cjs'), ...args],
    { env, stdio: 'inherit', windowsHide: true },
  );
  if (result.error || result.status !== 0)
    throw new Error('Monitoring artifact preparation/upload failed. Deployment has stopped.');
}
export async function prepareMonitoringArtifacts(source = process.env) {
  if (!source.NEXT_PUBLIC_MONITORING_DSN) return;
  const root = path.resolve('.monitoring');
  if (path.dirname(root) !== path.resolve('.') || path.basename(root) !== '.monitoring')
    throw new Error('Unexpected private artifact path.');
  try {
    if ((await lstat(root)).isSymbolicLink())
      throw new Error('Private artifact directory must not be a symlink.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await rm(root, { recursive: true, force: true });
  await mkdir(root, { recursive: true });
  const browser = path.resolve('.open-next/assets/_next/static');
  monitoringCommand(['sourcemap', 'inject', browser], {
    ...source,
    SENTRY_AUTH_TOKEN: '',
  });
  monitoringCommand(['sourcemap', 'inject', path.resolve('.next/static')], {
    ...source,
    SENTRY_AUTH_TOKEN: '',
  });
  await cp(browser, path.join(root, 'browser'), {
    recursive: true,
    force: true,
  });
  await cp(path.resolve('.next/server'), path.join(root, 'server'), {
    recursive: true,
    force: true,
    filter: (file) => !file.includes('node_modules'),
  });
  // Source maps are private artifacts. Delete only files under these verified build roots.
  for (const directory of [browser, path.resolve('.next/static')])
    for (const file of await filesIn(directory)) if (file.endsWith('.map')) await rm(file);
  const worker = spawnSync(
    process.execPath,
    [
      path.resolve('node_modules/wrangler/bin/wrangler.js'),
      'deploy',
      '--dry-run',
      '--outdir',
      path.join(root, 'worker'),
      '--upload-source-maps',
    ],
    {
      env: {
        ...source,
        CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
        SENTRY_AUTH_TOKEN: '',
      },
      stdio: 'inherit',
      windowsHide: true,
    },
  );
  if (worker.error || worker.status !== 0)
    throw new Error('Private Worker source-map generation failed.');
  if (
    !(await filesIn(path.join(root, 'browser'))).some((file) => file.endsWith('.map')) ||
    !(await filesIn(path.join(root, 'worker'))).some((file) => file.endsWith('.map'))
  )
    throw new Error('Required monitoring maps were not generated.');
  monitoringCommand(['sourcemap', 'inject', path.join(root, 'worker')], {
    ...source,
    SENTRY_AUTH_TOKEN: '',
  });
  const workerHash = createHash('sha256')
    .update(await readFile(path.join(root, 'worker', 'worker.js')))
    .digest('hex');
  if (gzipSync(await readFile(path.join(root, 'worker', 'worker.js'))).length >= 3 * 1024 * 1024)
    throw new Error('Monitoring Worker exceeds the Cloudflare Free compressed size limit.');
  const configFile = path.join(root, 'wrangler-prepared.json');
  await writeFile(configFile, JSON.stringify(await monitoringWorkerConfiguration()));
  const prepared = spawnSync(
    process.execPath,
    [
      path.resolve('node_modules/wrangler/bin/wrangler.js'),
      'deploy',
      '--config',
      configFile,
      '--no-bundle',
      '--dry-run',
      '--outdir',
      path.join(root, 'dry-run'),
    ],
    {
      env: { ...source, SENTRY_AUTH_TOKEN: '', CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false' },
      stdio: 'inherit',
      windowsHide: true,
    },
  );
  if (prepared.error || prepared.status !== 0)
    throw new Error('Prepared monitoring Worker failed its deployment dry run.');
  await writeFile(
    path.join(root, 'manifest.json'),
    JSON.stringify({
      workerHash,
      release: source.NEXT_PUBLIC_MONITORING_RELEASE,
      environment: source.NEXT_PUBLIC_MONITORING_ENVIRONMENT,
      dsn: source.NEXT_PUBLIC_MONITORING_DSN,
    }),
  );
}
export async function monitoringWorkerConfiguration() {
  const configuration = JSON.parse(await readFile('wrangler.json', 'utf8'));
  configuration.main = path.resolve('.monitoring/worker/worker.js');
  configuration.assets.directory = path.resolve('.open-next/assets');
  configuration.find_additional_modules = true;
  return configuration;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename))
  await prepareMonitoringArtifacts();
