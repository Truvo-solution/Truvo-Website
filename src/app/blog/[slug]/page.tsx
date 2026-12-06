import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppConfig } from '@/shared/config/AppConfig';
import {
  BlogPostArticle,
  createSanityBlogGateway,
  getBlogPostBySlug,
  getBlogPosts,
} from '@/features/blog';
import { Footer, Header } from '@/widgets/site-shell';

export const revalidate = 60;

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug, createSanityBlogGateway());
  if (!post) {
    return { title: 'Article Not Found — TRUVO' };
  }
  return {
    title: `${post.title} — TRUVO Journal`,
    description: post.summary || 'Insights from TRUVO.',
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const gateway = createSanityBlogGateway();
  const [post, allPosts] = await Promise.all([
    getBlogPostBySlug(slug, gateway),
    getBlogPosts(gateway),
  ]);
  if (!post) notFound();

  const relatedPosts = allPosts.filter((item) => item.slug !== post.slug).slice(0, 3);

  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@400;500;600&family=Funnel+Sans:wght@400;500;600&display=swap"
      />
      <Header />
      <main id="main">
        <BlogPostArticle post={post} relatedPosts={relatedPosts} />
      </main>
      <Footer year={AppConfig.copyrightYear} />
    </>
  );
}
