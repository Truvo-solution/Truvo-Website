import type { Metadata } from 'next';
import { createSanityBlogGateway, getBlogPosts } from '@/features/blog';
import { BlogView } from '@/widgets/site-shell';

export const metadata: Metadata = {
  title: 'Blog — TRUVO',
  description:
    'Perspectives on brand strategy, creative systems, and digital performance from TRUVO.',
};

export const revalidate = 60;

export default async function BlogPage() {
  const posts = await getBlogPosts(createSanityBlogGateway());
  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@400;500;600&family=Funnel+Sans:wght@400;500;600&display=swap"
      />
      <BlogView posts={posts} />
    </>
  );
}
