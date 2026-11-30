import { beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => vi.resetModules());

describe('metadata configuration', () => {
  it('does not emit a relative sitemap URL when the domain is unconfigured', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    const { default: sitemap } = await import('@/app/sitemap');
    expect(sitemap()).toEqual([]);
  });
  it('generates absolute sitemap and robots links for the configured domain', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com/');
    const { default: sitemap } = await import('@/app/sitemap');
    const { default: robots } = await import('@/app/robots');
    expect(sitemap()).toEqual([expect.objectContaining({ url: 'https://example.com/' })]);
    expect(robots().sitemap).toBe('https://example.com/sitemap.xml');
    vi.unstubAllEnvs();
  });
});
