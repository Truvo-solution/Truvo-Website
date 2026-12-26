import 'server-only';
import { cache } from 'react';
import { loadPublishedProjects } from '@/features/work/application/projects';
import { loadHomepageProjectSection } from '@/features/work/application/projectSection';
import type { PublicProject } from '@/features/work/domain/project';
import {
  createFirestoreProjectGateway,
  createProjectSectionSettingsReader,
} from '@/features/work/infrastructure/firestoreProjects.server';
import { WorkSectionView } from './WorkSectionView';

export const getPublishedProjectCatalog = cache(() =>
  loadPublishedProjects(createFirestoreProjectGateway()),
);
export const getHomepageProjectSection = cache(() =>
  loadHomepageProjectSection(createProjectSectionSettingsReader(), createFirestoreProjectGateway()),
);
export function WorkSection({ projects }: { projects: PublicProject[] }) {
  if (!projects.length) return null;
  return <WorkSectionView projects={projects} />;
}
