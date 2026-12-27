import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppConfig } from '@/shared/config/AppConfig';
import {
  BlogPostArticle,
  createSanityBlogGateway,
  getBlogPostBySlug,
  getBlogPosts,
} from '@/features/blog';
import { JsonLd } from '@/shared/lib/seo/JsonLd';
import { createPageMetadata } from '@/shared/lib/seo/metadata';
import { createArticleData, createBreadcrumbData } from '@/shared/lib/seo/structuredData';
import { Footer, Header } from '@/widgets/site-shell';

export const revalidate = 60;

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

const fallbackSummary = 'Insights from Truvo.';
const articlePath = (slug: string) => `/blog/${encodeURIComponent(slug)}`;

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug, createSanityBlogGateway());
  if (!post) {
    return { title: 'Article Not Found — TRUVO' };
  }
  return createPageMetadata({
    title: `${post.title} | Truvo`,
    description: post.summary || fallbackSummary,
    path: articlePath(post.slug),
    image: post.coverImage ?? post.profileImage,
    publishedAt: post.publishedAt,
  });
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

  const path = articlePath(post.slug);

  return (
    <>
      <JsonLd
        data={[
          ...createArticleData({
            title: post.title,
            description: post.summary || fallbackSummary,
            path,
            image: (post.coverImage ?? post.profileImage)?.url,
            publishedAt: post.publishedAt,
          }),
          ...createBreadcrumbData([
            { name: 'Home', path: '/' },
            { name: 'Blog', path: '/blog' },
            { name: post.title, path },
          ]),
        ]}
      />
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
