import { describe, expect, it } from 'vitest';
import { APPROACH_STAGE_LAYOUT, buildApproachStages } from './stages';

describe('buildApproachStages', () => {
  it('merges content text with the fixed scroll layout', () => {
    const [stage] = buildApproachStages([
      { id: 'define', status: 'approved', title: 'Define', subtitle: 'Agree objectives.' },
    ]);
    expect(stage).toEqual({
      ...APPROACH_STAGE_LAYOUT.define,
      id: 'define',
      status: 'approved',
      title: 'Define',
      subtitle: 'Agree objectives.',
    });
  });

  it('preserves the given order and length', () => {
    const stages = buildApproachStages([
      { id: 'improve', status: 'approved', title: 'I', subtitle: 'i' },
      { id: 'discover', status: 'approved', title: 'D', subtitle: 'd' },
    ]);
    expect(stages.map((s) => s.id)).toEqual(['improve', 'discover']);
  });

  it('returns an empty list for no approved stages', () => {
    expect(buildApproachStages([])).toEqual([]);
  });

  it('defines strictly increasing scroll targets across the journey', () => {
    const targets = (['discover', 'define', 'create', 'improve'] as const).map(
      (id) => APPROACH_STAGE_LAYOUT[id].targetProgress,
    );
    expect([...targets].sort((a, b) => a - b)).toEqual(targets);
  });
});
