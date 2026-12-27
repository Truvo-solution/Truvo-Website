import type { MetadataRoute } from 'next';
import { createSanityBlogGateway, getBlogPosts } from '@/features/blog';
import { legalPages } from '@/features/legal';
import { servicePages } from '@/features/services';
import { AppConfig } from '@/shared/config/AppConfig';

// Matches the blog routes, so newly published posts appear without a redeploy.
export const revalidate = 60;

function toLastModified(publishedAt?: string): { lastModified?: string } {
  const timestamp = publishedAt ? Date.parse(publishedAt) : Number.NaN;
  return Number.isNaN(timestamp) ? {} : { lastModified: new Date(timestamp).toISOString() };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = AppConfig.siteUrl;
  if (!siteUrl) return [];

  const posts = await getBlogPosts(createSanityBlogGateway());

  return [
    {
      url: `${siteUrl}/`,
      changeFrequency: 'monthly',
      priority: 1,
    },
    ...servicePages.map(({ path }) => ({
      url: `${siteUrl}${path}`,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    })),
    {
      url: `${siteUrl}/blog`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...posts.map((post) => ({
      url: `${siteUrl}/blog/${encodeURIComponent(post.slug)}`,
      ...toLastModified(post.publishedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    ...legalPages.map(({ path }) => ({
      url: `${siteUrl}${path}`,
      changeFrequency: 'yearly' as const,
      priority: 0.2,
    })),
  ];
}
