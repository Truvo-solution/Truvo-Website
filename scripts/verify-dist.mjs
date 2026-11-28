#!/usr/bin/env node
// Fails the build when the deployable output contains confidential files or secrets.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanDist } from './lib/scan-dist.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.resolve(root, process.argv[2] ?? 'dist');

// Brand guard (P1): the previous "Nexus Lab" identity must never ship again.
// VERIFY_DIST_BANNED adds further comma-separated strings.
export const DEFAULT_BANNED_STRINGS = ['nexus'];
const bannedStrings = [
  ...DEFAULT_BANNED_STRINGS,
  ...(process.env.VERIFY_DIST_BANNED ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
];

const { files, problems } = await scanDist(distDir, { env: process.env, bannedStrings });

if (problems.length > 0) {
  console.error(`verify-dist: ${problems.length} problem(s) in ${path.relative(root, distDir)}/`);
  for (const p of problems) console.error(`  ✗ ${p.file}: ${p.reason}`);
  process.exit(1);
}
console.log(`verify-dist: ${files} files checked, no confidential files or secrets found.`);
