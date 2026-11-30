'use client';
import { useState } from 'react';
import {
  filterWorkConcepts,
  workConcepts,
  workFilters,
  type WorkFilter,
} from '@/features/work/domain/work';

export function useWorkFilter() {
  const [workFilter, selectFilter] = useState<WorkFilter>('All');
  return {
    workFilter,
    selectFilter,
    visibleWork: filterWorkConcepts(workConcepts, workFilter),
    filters: workFilters,
  };
}
