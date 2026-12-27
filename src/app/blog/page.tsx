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
