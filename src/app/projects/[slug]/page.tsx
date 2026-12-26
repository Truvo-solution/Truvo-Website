import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedProjectCatalog, ProjectDetails } from '@/features/work';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await getPublishedProjectCatalog();
  const project = catalog.projects.find((entry) => entry.slug === slug);
  return project
    ? {
        title: project.title,
        description: project.description,
        alternates: { canonical: `/projects/${project.slug}` },
      }
    : { title: 'Project unavailable', robots: { index: false } };
}
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const catalog = await getPublishedProjectCatalog();
  if (catalog.status === 'unavailable')
    return (
      <main id="main" className="section-pad container section-dark">
        <h1>Projects are temporarily unavailable</h1>
        <p>Please try again later.</p>
        <a href="/">Back to website</a>
      </main>
    );
  const project = catalog.projects.find((entry) => entry.slug === slug);
  if (!project) notFound();
  return <ProjectDetails project={project} />;
}
