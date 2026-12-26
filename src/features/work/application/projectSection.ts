import type { ProjectReadGateway, PublicProject } from '../domain/project';
import {
  projectSectionSettingsSchema,
  type ProjectSectionSettingsReader,
} from '../domain/projectSection';
import { loadPublishedProjects } from './projects';
export type HomepageProjectSection = {
  visible: boolean;
  projects: PublicProject[];
  status: 'visible' | 'disabled' | 'empty' | 'unavailable';
};
export async function loadHomepageProjectSection(
  settings: ProjectSectionSettingsReader,
  projects: ProjectReadGateway,
): Promise<HomepageProjectSection> {
  try {
    const setting = projectSectionSettingsSchema.parse(await settings.read());
    if (!setting.enabled || setting.revision < 1)
      return { visible: false, projects: [], status: 'disabled' };
    const catalog = await loadPublishedProjects(projects);
    if (catalog.status === 'unavailable')
      return { visible: false, projects: [], status: 'unavailable' };
    return catalog.projects.length
      ? { visible: true, projects: catalog.projects, status: 'visible' }
      : { visible: false, projects: [], status: 'empty' };
  } catch {
    return { visible: false, projects: [], status: 'unavailable' };
  }
}
