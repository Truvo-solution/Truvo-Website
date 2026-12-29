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
      'https://example.com/services/business-automation',
      'https://example.com/services/management-systems',
      'https://example.com/services/software-development',
      'https://example.com/services/website-development',
      'https://example.com/services/it-solutions',
      'https://example.com/blog',
      'https://example.com/privacy-policy',
      'https://example.com/terms-and-conditions',
    ]);
    expect(robots().sitemap).toBe('https://example.com/sitemap.xml');
    expect(robots().rules).toEqual([
      { userAgent: '*', allow: '/', disallow: '/api/' },
      { userAgent: 'Google-Extended', allow: '/', disallow: '/api/' },
    ]);
  });

  it('lists every published blog post with its publication date', async () => {
    listPosts.mockResolvedValue([
      { slug: 'first-post', publishedAt: '2026-12-01T10:00:00Z' },
      { slug: 'brand & growth' },
      { slug: 'bad-date', publishedAt: 'not-a-date' },
    ]);
    const posts = (await loadSitemap('https://example.com')).filter(({ url }) =>
      url.includes('/blog/'),
    );

    expect(posts.map((entry) => entry.url)).toEqual([
      'https://example.com/blog/first-post',
      'https://example.com/blog/brand%20%26%20growth',
      'https://example.com/blog/bad-date',
    ]);
    expect(posts[0].lastModified).toBe('2026-12-01T10:00:00.000Z');
    expect(posts[1]).not.toHaveProperty('lastModified');
    expect(posts[2]).not.toHaveProperty('lastModified');
  });

  it('gives every page its own canonical address and sharing details', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com');
    const { createPageMetadata } = await import('@/shared/lib/seo/metadata');
    const metadata = createPageMetadata({
      title: 'A post',
      description: 'About it',
      path: '/blog/a-post',
      publishedAt: '2026-12-01T10:00:00Z',
    });
    expect(metadata.alternates?.canonical).toBe('/blog/a-post');
    expect(metadata.openGraph).toMatchObject({
      title: 'A post',
      type: 'article',
      url: '/blog/a-post',
    });
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image', title: 'A post' });
  });

  it('describes the business in Jaffna, and only for a configured domain', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com');
    const configured = await import('@/shared/lib/seo/structuredData');
    expect(configured.createBusinessData(['Website development'])[0]).toMatchObject({
      '@type': 'ProfessionalService',
      name: 'Truvo Solutions',
      alternateName: 'Truvo',
      url: 'https://example.com/',
      address: { addressLocality: 'Jaffna', addressCountry: 'LK' },
    });

    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    const unconfigured = await import('@/shared/lib/seo/structuredData');
    expect(unconfigured.createBusinessData([])).toEqual([]);
  });
});
