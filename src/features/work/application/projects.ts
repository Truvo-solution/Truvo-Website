import {
  projectSchema,
  selectPublishedProjects,
  toPublicProject,
  type Project,
  type ProjectEditGateway,
  type ProjectReadGateway,
  type PublicProject,
} from '@/features/work/domain/project';

export type ProjectCatalog = { status: 'ready' | 'unavailable'; projects: PublicProject[] };
export async function loadPublishedProjects(gateway: ProjectReadGateway): Promise<ProjectCatalog> {
  try {
    const projects = selectPublishedProjects(await gateway.listPublished()).map(toPublicProject);
    return { status: 'ready', projects };
  } catch {
    return { status: 'unavailable', projects: [] };
  }
}
export async function saveProject(input: Project, gateway: ProjectEditGateway): Promise<Project> {
  return gateway.save(projectSchema.parse(input));
}

export class ProjectDeletionError extends Error {}
export async function deleteProject(
  project: Project,
  confirmation: string,
  gateway: ProjectEditGateway,
): Promise<void> {
  const parsed = projectSchema.parse(project);
  if (parsed.status !== 'archived' || parsed.revision < 1)
    throw new ProjectDeletionError('Archive and save this project before deleting it.');
  if (confirmation !== parsed.slug)
    throw new ProjectDeletionError('Type the exact project slug to confirm permanent deletion.');
  await gateway.remove(parsed);
}
