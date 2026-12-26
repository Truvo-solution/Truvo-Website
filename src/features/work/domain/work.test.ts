import { describe, expect, it } from 'vitest';
import { filterWorkConcepts } from './work';
import { publishedProjects } from '../../../../tests/fixtures/projects';

describe('project selection', () => {
  it('shows all published input without exposing its mutable array', () => {
    const result = filterWorkConcepts(publishedProjects, 'All');
    expect(result).toEqual(publishedProjects);
    expect(result).not.toBe(publishedProjects);
  });
  it.each(['Brand', 'Creative', 'Digital'] as const)('selects only %s projects', (filter) => {
    const source = Object.freeze([...publishedProjects]);
    const result = filterWorkConcepts(source, filter);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((item) => item.category === filter)).toBe(true);
    expect(source).toHaveLength(3);
  });
  it('supports an empty catalogue', () => expect(filterWorkConcepts([], 'All')).toEqual([]));
});
