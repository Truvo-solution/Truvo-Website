import { describe, expect, it } from 'vitest';
import { filterWorkConcepts, workConcepts } from './work';

describe('creative-direction selection', () => {
  it('shows every concept for All without exposing the mutable source array', () => {
    const result = filterWorkConcepts(workConcepts, 'All');
    expect(result).toEqual(workConcepts);
    expect(result).not.toBe(workConcepts);
  });
  it.each(['Brand', 'Creative', 'Digital'] as const)('selects only %s concepts', (filter) => {
    const source = Object.freeze([...workConcepts]);
    const result = filterWorkConcepts(source, filter);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((item) => item.category === filter)).toBe(true);
    expect(source).toHaveLength(3);
  });
  it('supports an empty catalogue', () => expect(filterWorkConcepts([], 'All')).toEqual([]));
});
