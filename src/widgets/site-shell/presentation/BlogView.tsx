import { ThoughtLeadershipBlogSection } from '@/features/blog';
import type { BlogPostSummary } from '@/features/blog';
import { AppConfig } from '@/shared/config/AppConfig';
import { Footer } from '@/widgets/site-shell/presentation/Footer';
import { Header } from '@/widgets/site-shell/presentation/Header';

export interface BlogViewProps {
  posts: BlogPostSummary[];
}

export function BlogView({ posts }: BlogViewProps) {
  return (
    <>
      <Header />
      <ThoughtLeadershipBlogSection posts={posts} />
      <Footer year={AppConfig.copyrightYear} />
    </>
  );
}
