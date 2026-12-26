'use client';
import { useState } from 'react';
import type { PublicProject } from '@/features/work/domain/project';
import { filterWorkConcepts, workFilters, type WorkFilter } from '@/features/work/domain/work';

export function useWorkFilter(projects: readonly PublicProject[]) {
  const [workFilter, selectFilter] = useState<WorkFilter>('All');
  return {
    workFilter,
    selectFilter,
    visibleWork: filterWorkConcepts(projects, workFilter),
    filters: workFilters,
  };
}
