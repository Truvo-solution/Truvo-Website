import type { Metadata } from 'next';
import { getHomepageProjectSection } from '@/features/work';
export const dynamic = 'force-dynamic';
import { BlogView } from '@/widgets/site-shell';

export const metadata: Metadata = {
  title: 'Blog — TRUVO',
  description:
    'Perspectives on brand strategy, creative systems, and digital performance from TRUVO.',
};

export default async function BlogPage() {
  const projectSection = await getHomepageProjectSection();
  return <BlogView projectsVisible={projectSection.visible} />;
}
