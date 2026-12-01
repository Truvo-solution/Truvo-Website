import type { Metadata } from 'next';
import { BlogView } from '@/widgets/site-shell';

export const metadata: Metadata = {
  title: 'Blog — TRUVO',
  description:
    'Perspectives on brand strategy, creative systems, and digital performance from TRUVO.',
};

export default function BlogPage() {
  return <BlogView />;
}
