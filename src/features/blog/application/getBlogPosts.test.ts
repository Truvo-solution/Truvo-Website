import { describe, expect, it, vi } from 'vitest';
import { getBlogPostBySlug, getBlogPosts } from './getBlogPosts';
import { createSanityBlogGateway } from '@/features/blog/infrastructure/sanityBlogGateway.server';

describe('TRUVO blog use cases & Sanity gateway', () => {
  it('returns an empty list and null post gracefully when Sanity projectId is unconfigured', async () => {
    const gateway = createSanityBlogGateway({ projectId: '' });
    await expect(getBlogPosts(gateway)).resolves.toEqual([]);
    await expect(getBlogPostBySlug('any-slug', gateway)).resolves.toBeNull();
  });

  it('returns null without querying gateway when slug is blank', async () => {
    const getPostBySlug = vi.fn();
    await expect(
      getBlogPostBySlug('   ', { listPosts: vi.fn(), getPostBySlug }),
    ).resolves.toBeNull();
    expect(getPostBySlug).not.toHaveBeenCalled();
  });

  it('delegates post listing and slug lookup to the injected BlogGateway', async () => {
    const sample = {
      id: 'post-1',
      slug: 'connected-brand-growth',
      number: '01',
      category: 'Brand Strategy',
      readTime: '4 min read',
      title: 'Connected Brand Growth',
      summary: 'How strategy compounds performance.',
      body: [],
    };
    const gateway = {
      listPosts: vi.fn().mockResolvedValue([sample]),
      getPostBySlug: vi.fn().mockResolvedValue(sample),
    };

    await expect(getBlogPosts(gateway)).resolves.toEqual([sample]);
    await expect(getBlogPostBySlug(' connected-brand-growth ', gateway)).resolves.toEqual(sample);
    expect(gateway.getPostBySlug).toHaveBeenCalledWith('connected-brand-growth');
  });
});
