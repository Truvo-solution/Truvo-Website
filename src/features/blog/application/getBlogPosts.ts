import type { BlogGateway } from '@/features/blog/domain/BlogGateway';
import type { BlogPostDetail, BlogPostSummary } from '@/features/blog/domain/blog';

export async function getBlogPosts(gateway: BlogGateway): Promise<BlogPostSummary[]> {
  return gateway.listPosts();
}

export async function getBlogPostBySlug(
  slug: string,
  gateway: BlogGateway,
): Promise<BlogPostDetail | null> {
  const normalized = slug.trim();
  if (!normalized) return null;
  return gateway.getPostBySlug(normalized);
}
