// @vitest-environment node
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { scanDist, sensitiveEnvValues } from './scan-dist.mjs';

let dir;
beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'scan-dist-'));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function put(rel, content = '') {
  const full = path.join(dir, rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, content);
}

describe('scanDist', () => {
  it('passes a clean build', async () => {
    await put('index.html', '<h1>TRUVO</h1>');
    await put('_astro/app.js', 'console.log("ok")');
    const result = await scanDist(dir);
    expect(result).toEqual({ files: 2, problems: [] });
  });

  it('reports a missing build directory', async () => {
    const result = await scanDist(path.join(dir, 'nope'));
    expect(result.problems[0].reason).toMatch(/not found/);
  });

  it.each(['contract.docx', 'cashflow.xlsx', 'deck.pptx', 'server.pem', '.env', '.env.production'])(
    'rejects confidential file %s',
    async (name) => {
      await put(`assets/${name}`, 'x');
      const { problems } = await scanDist(dir);
      expect(problems).toHaveLength(1);
      expect(problems[0].reason).toMatch(/forbidden file type/);
    },
  );

  it('rejects anything under the business documents folder, case-insensitively', async () => {
    await put('Buissnes Suit/logo.png', 'x');
    const { problems } = await scanDist(dir);
    expect(problems.map((p) => p.reason)).toContain('forbidden path "buissnes suit"');
  });

  it.each([
    ['private key block', '-----BEGIN RSA PRIVATE KEY-----\nabc'],
    ['AWS access key id', 'const k="AKIAABCDEFGHIJKLMNOP"'],
    ['Resend API key', 'key:"re_abcd1234_ABCDEFGHIJKLMNOPQRST"'],
    ['Stripe live secret key', 'sk_live_0123456789abcdefABCD'],
    ['GitHub token', `ghp_${'a'.repeat(36)}`],
  ])('detects a %s in text output', async (name, content) => {
    await put('_astro/chunk.js', content);
    const { problems } = await scanDist(dir);
    expect(problems.map((p) => p.reason)).toContain(`possible ${name}`);
  });

  it('does not scan binary files for secrets', async () => {
    await put('img/photo.png', 'sk_live_0123456789abcdefABCD');
    expect((await scanDist(dir)).problems).toEqual([]);
  });

  it('detects leaked values of server-side env vars', async () => {
    await put('_astro/chunk.js', 'fetch(u,{headers:{a:"super-secret-value-123"}})');
    const { problems } = await scanDist(dir, {
      env: { TURNSTILE_SECRET_KEY: 'super-secret-value-123' },
    });
    expect(problems[0].reason).toBe(
      'value of server-side variable TURNSTILE_SECRET_KEY is exposed',
    );
  });

  it('flags banned strings case-insensitively', async () => {
    await put('index.html', '<title>Nexus Lab</title>');
    const { problems } = await scanDist(dir, { bannedStrings: ['NEXUS LAB'] });
    expect(problems[0].reason).toBe('banned string "nexus lab"');
  });
});

describe('sensitiveEnvValues', () => {
  it('selects only long values of secret-looking, non-public variables', () => {
    const picked = sensitiveEnvValues({
      RESEND_API_KEY: 're_123456789',
      UPSTASH_REDIS_REST_TOKEN: 'tok-123456789',
      PUBLIC_TURNSTILE_SITE_KEY: 'public-site-key-123',
      SHORT_SECRET: 'abc',
      NODE_ENV: 'production',
      EMPTY_TOKEN: undefined,
    });
    expect(picked.map((p) => p.name).sort()).toEqual([
      'RESEND_API_KEY',
      'UPSTASH_REDIS_REST_TOKEN',
    ]);
  });
});
