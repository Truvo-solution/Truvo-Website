import type { Metadata } from 'next';
import { createSanityBlogGateway, getBlogPosts } from '@/features/blog';
import { createPageMetadata } from '@/shared/lib/seo/metadata';
import { BlogView } from '@/widgets/site-shell';

export const metadata: Metadata = createPageMetadata({
  title: 'Blog: Software, Automation & Business Technology | Truvo',
  description:
    'Practical articles on software, automation, websites and business technology from Truvo, an IT company in Jaffna, Sri Lanka.',
  path: '/blog',
});

export const revalidate = 60;

export default async function BlogPage() {
  const posts = await getBlogPosts(createSanityBlogGateway());
  return <BlogView posts={posts} />;
}
