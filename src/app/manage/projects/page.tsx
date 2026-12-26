import type { Metadata } from 'next';
import { ProjectManager } from '@/features/work';
export const metadata: Metadata = {
  title: 'Manage projects',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';
export default function ManageProjectsPage() {
  return <ProjectManager />;
}
