// Scans a build output directory for files and content that must never be deployed.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

/** File types that only belong in internal business storage, never on the website. */
export const FORBIDDEN_EXTENSIONS = [
  '.docx',
  '.doc',
  '.xlsx',
  '.xls',
  '.pptx',
  '.ppt',
  '.pem',
  '.key',
  '.p12',
  '.env',
];

/** Path fragments that indicate confidential or development-only material. */
export const FORBIDDEN_PATH_FRAGMENTS = [
  'buissnes suit',
  'business suit',
  '.git/',
  'node_modules/',
];

/** High-confidence secret formats. Kept specific to avoid false positives on minified code. */
export const SECRET_PATTERNS = [
  { name: 'private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'AWS access key id', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Resend API key', re: /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}\b/ },
  { name: 'Stripe live secret key', re: /\bsk_live_[A-Za-z0-9]{16,}\b/ },
  { name: 'GitHub token', re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: 'Slack token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: 'Sentry auth token', re: /\bsntrys_[A-Za-z0-9_=]{20,}\b/ },
];

const TEXT_EXTENSIONS = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.txt',
  '.xml',
  '.svg',
  '.map',
  '.webmanifest',
]);
const SENSITIVE_ENV_NAME = /(SECRET|TOKEN|PASSWORD|PRIVATE|API_KEY|_KEY)$/;

/** Values of server-side secrets present in the build environment; none may appear in output. */
export function sensitiveEnvValues(env) {
  return Object.entries(env)
    .filter(
      ([name, value]) =>
        SENSITIVE_ENV_NAME.test(name) &&
        !name.startsWith('PUBLIC_') &&
        typeof value === 'string' &&
        value.length >= 8,
    )
    .map(([name, value]) => ({ name, value }));
}

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

/**
 * @param {string} distDir
 * @param {{ env?: Record<string, string | undefined>, bannedStrings?: string[] }} [options]
 * @returns {Promise<{ files: number, problems: { file: string, reason: string }[] }>}
 */
export async function scanDist(distDir, options = {}) {
  const info = await stat(distDir).catch(() => null);
  if (!info?.isDirectory()) {
    return { files: 0, problems: [{ file: distDir, reason: 'build output directory not found' }] };
  }
  const secrets = sensitiveEnvValues(options.env ?? {});
  const banned = (options.bannedStrings ?? []).map((s) => s.toLowerCase());
  const problems = [];
  const files = await walk(distDir);

  for (const file of files) {
    const rel = path.relative(distDir, file).split(path.sep).join('/');
    const lower = rel.toLowerCase();
    const ext = path.extname(lower);

    if (FORBIDDEN_EXTENSIONS.includes(ext) || path.basename(lower).startsWith('.env')) {
      problems.push({ file: rel, reason: `forbidden file type "${ext || path.basename(lower)}"` });
    }
    const fragment = FORBIDDEN_PATH_FRAGMENTS.find((f) => `${lower}/`.includes(f));
    if (fragment) problems.push({ file: rel, reason: `forbidden path "${fragment}"` });

    if (!TEXT_EXTENSIONS.has(ext)) continue;
    const content = await readFile(file, 'utf8');
    for (const { name, re } of SECRET_PATTERNS) {
      if (re.test(content)) problems.push({ file: rel, reason: `possible ${name}` });
    }
    for (const { name } of secrets.filter(({ value }) => content.includes(value))) {
      problems.push({ file: rel, reason: `value of server-side variable ${name} is exposed` });
    }
    const lowerContent = content.toLowerCase();
    for (const word of banned.filter((w) => lowerContent.includes(w))) {
      problems.push({ file: rel, reason: `banned string "${word}"` });
    }
  }
  return { files: files.length, problems };
}
