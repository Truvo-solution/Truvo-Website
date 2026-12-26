import { projectCategories, type PublicProject } from './project';

export type WorkConcept = PublicProject;
export const workFilters = ['All', ...projectCategories] as const;
export type WorkFilter = (typeof workFilters)[number];
export function filterWorkConcepts(
  source: readonly PublicProject[],
  filter: WorkFilter,
): PublicProject[] {
  return source.filter((item) => filter === 'All' || item.category === filter);
}
