import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { setTimeout as pause } from 'node:timers/promises';
import { createServer } from 'node:net';

// Official firebase-tools 15.38.1 emulator manifest; pinned and verified before execution.
const version = '1.22.0';
const expected = '9b6498b7f62714d67f48f59b3818883cd682dbcd46b9f59511de81c97bb5166c';
export const demoProjectId = 'demo-truvo-projects';
export const emulatorHost = '127.0.0.1:8080';
export const demoEnvironment = {
  FIRESTORE_EMULATOR_HOST: emulatorHost,
  NEXT_PUBLIC_FIREBASE_ENVIRONMENT: 'development',
  NEXT_PUBLIC_FIREBASE_DEVELOPMENT_PROJECT_ID: demoProjectId,
  NEXT_PUBLIC_FIREBASE_PRODUCTION_PROJECT_ID: 'demo-truvo-production',
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: demoProjectId,
  NEXT_PUBLIC_FIREBASE_API_KEY: 'demo-web-key',
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: `${demoProjectId}.firebaseapp.com`,
  NEXT_PUBLIC_FIREBASE_APP_ID: '1:123456789:web:abcdef',
  FIREBASE_ENVIRONMENT: 'development',
  FIREBASE_PROJECT_ID: demoProjectId,
};
async function checksum(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}
async function emulatorJar() {
  const folder = path.resolve('.firebase-emulators');
  await mkdir(folder, { recursive: true });
  const file = path.join(folder, `cloud-firestore-emulator-v${version}.jar`);
  try {
    if ((await checksum(file)) !== expected)
      throw new Error('Cached emulator checksum mismatch; do not execute it.');
    return file;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const temporary = `${file}.${process.pid}.download`;
  try {
    console.log('Downloading the pinned Firestore emulator for local-only tests.');
    const response = await fetch(
      `https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v${version}.jar`,
      { signal: AbortSignal.timeout(180000), redirect: 'error' },
    );
    if (!response.ok || !response.body)
      throw new Error('Could not download the official Firestore emulator.');
    await pipeline(Readable.fromWeb(response.body), createWriteStream(temporary, { flags: 'wx' }));
    if ((await checksum(temporary)) !== expected)
      throw new Error('Downloaded emulator checksum mismatch; refusing execution.');
    await rename(temporary, file);
    return file;
  } finally {
    await rm(temporary, { force: true });
  }
}
export async function withFirestoreEmulator(callback) {
  const java = spawnSync('java', ['-version'], { encoding: 'utf8', windowsHide: true });
  const major = Number((java.stderr || '').match(/version "(\d+)/)?.[1]);
  if (java.error || major < 21 || !major)
    throw new Error('Java 21+ is required for Firestore rules and server-content tests.');
  const file = await emulatorJar();
  await new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', () =>
      reject(new Error('Port 8080 must be free for the isolated Firestore emulator.')),
    );
    server.listen(8080, '127.0.0.1', () => server.close(resolve));
  });
  const child = spawn(
    'java',
    [
      '-jar',
      file,
      '--host',
      '127.0.0.1',
      '--port',
      '8080',
      '--project_id',
      demoProjectId,
      '--rules',
      path.resolve('firebase/firestore.rules'),
      '--single_project_mode',
      'true',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true },
  );
  let diagnostics = '';
  child.stderr.on('data', (chunk) => {
    diagnostics = (diagnostics + chunk).slice(-5000);
  });
  child.on('error', () => {});
  try {
    let ready = false;
    for (let attempt = 0; attempt < 80; attempt++) {
      if (child.exitCode !== null) break;
      try {
        await fetch(`http://${emulatorHost}/`, { signal: AbortSignal.timeout(500) });
        ready = true;
        break;
      } catch {
        await pause(250);
      }
    }
    if (!ready) throw new Error(`Firestore emulator could not start. ${diagnostics}`);
    console.log(`Isolated Firestore emulator ready for ${demoProjectId}.`);
    await callback({ ...process.env, ...demoEnvironment });
  } catch (failure) {
    console.error(diagnostics);
    throw failure;
  } finally {
    child.kill('SIGTERM');
    await Promise.race([new Promise((resolve) => child.once('exit', resolve)), pause(4000)]);
    if (child.exitCode === null) child.kill('SIGKILL');
    // Some Windows Java launchers leave their JVM child after the launcher exits.
    // Reap only the emulator that owns our previously-free port and exact demo/JAR.
    if (process.platform === 'win32') {
      const cleanup =
        "$connections = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue; foreach ($connection in $connections) { $emulator = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $connection.OwningProcess); if ($emulator.Name -eq 'java.exe' -and $emulator.CommandLine.Contains($env:TRUVO_TEST_EMULATOR_JAR) -and $emulator.CommandLine.Contains('--project_id demo-truvo-projects')) { Stop-Process -Id $emulator.ProcessId -ErrorAction SilentlyContinue } }";
      spawnSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-EncodedCommand',
          Buffer.from(cleanup, 'utf16le').toString('base64'),
        ],
        {
          env: { ...process.env, TRUVO_TEST_EMULATOR_JAR: file },
          windowsHide: true,
          timeout: 10000,
        },
      );
    }
  }
}
export function runNode(args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { env, stdio: 'inherit', windowsHide: true });
    child.once('error', reject);
    child.once('exit', (code) =>
      code === 0 ? resolve() : reject(new Error('The isolated verification command failed.')),
    );
  });
}
