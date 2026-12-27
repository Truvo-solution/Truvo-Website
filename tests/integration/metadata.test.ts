import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const listPosts = vi.hoisted(() => vi.fn());

vi.mock('@/features/blog', () => ({
  createSanityBlogGateway: () => ({ listPosts, getPostBySlug: vi.fn() }),
  getBlogPosts: (gateway: { listPosts: () => Promise<unknown> }) => gateway.listPosts(),
}));

beforeEach(() => {
  vi.resetModules();
  listPosts.mockReset().mockResolvedValue([]);
});
afterEach(() => vi.unstubAllEnvs());

async function loadSitemap(siteUrl: string) {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', siteUrl);
  const { default: sitemap } = await import('@/app/sitemap');
  return sitemap();
}

describe('metadata configuration', () => {
  it('does not emit a relative sitemap URL when the domain is unconfigured', async () => {
    await expect(loadSitemap('')).resolves.toEqual([]);
    expect(listPosts).not.toHaveBeenCalled();
  });

  it('generates absolute sitemap and robots links for the configured domain', async () => {
    const entries = await loadSitemap('https://example.com/');
    const { default: robots } = await import('@/app/robots');
    expect(entries.map((entry) => entry.url)).toEqual([
      'https://example.com/',
      'https://example.com/blog',
    ]);
    expect(robots().sitemap).toBe('https://example.com/sitemap.xml');
  });

  it('lists every published blog post with its publication date', async () => {
    listPosts.mockResolvedValue([
      { slug: 'first-post', publishedAt: '2026-12-01T10:00:00Z' },
      { slug: 'brand & growth' },
      { slug: 'bad-date', publishedAt: 'not-a-date' },
    ]);
    const posts = (await loadSitemap('https://example.com')).slice(2);

    expect(posts.map((entry) => entry.url)).toEqual([
      'https://example.com/blog/first-post',
      'https://example.com/blog/brand%20%26%20growth',
      'https://example.com/blog/bad-date',
    ]);
    expect(posts[0].lastModified).toBe('2026-12-01T10:00:00.000Z');
    expect(posts[1]).not.toHaveProperty('lastModified');
    expect(posts[2]).not.toHaveProperty('lastModified');
  });
});
