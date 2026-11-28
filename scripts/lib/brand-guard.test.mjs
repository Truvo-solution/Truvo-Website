// @vitest-environment node
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');
const SCANNED = ['src', 'public'];
const SKIP = /\.test\.(ts|tsx|mjs)$/;

async function files(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await files(full)));
    else if (!SKIP.test(e.name)) out.push(full);
  }
  return out;
}

describe('brand guard (sources)', () => {
  it('has no reference to the previous "Nexus Lab" brand in src/ or public/', async () => {
    const offenders = [];
    for (const dir of SCANNED) {
      for (const file of await files(path.join(root, dir))) {
        const text = await readFile(file, 'utf8').catch(() => '');
        if (/nexus/i.test(text) || /nexus/i.test(path.basename(file))) {
          offenders.push(path.relative(root, file));
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
