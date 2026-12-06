import type { BlogPostDetail, BlogPostSummary } from './blog';

export interface BlogGateway {
  listPosts(): Promise<BlogPostSummary[]>;
  getPostBySlug(slug: string): Promise<BlogPostDetail | null>;
}
