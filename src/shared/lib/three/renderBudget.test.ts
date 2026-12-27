import { describe, expect, it, vi } from 'vitest';
import { createRenderBudget } from './renderBudget';

function play(budget: ReturnType<typeof createRenderBudget>, frameMs: number, frames: number) {
  let drawn = 0;
  for (let i = 1; i <= frames; i++) if (budget.shouldRender(1000 + i * frameMs)) drawn++;
  budget.resume();
  return drawn;
}

describe('createRenderBudget', () => {
  it('keeps full quality while the device keeps up', () => {
    const setPixelRatio = vi.fn();
    const budget = createRenderBudget({ basePixelRatio: 1.5, setPixelRatio });
    expect(play(budget, 16, 400)).toBe(400);
    expect(setPixelRatio).not.toHaveBeenCalled();
  });

  it('draws fewer pixels first and never goes above the base or below the readable minimum', () => {
    const setPixelRatio = vi.fn();
    const budget = createRenderBudget({ basePixelRatio: 1, setPixelRatio });
    expect(play(budget, 30, 400)).toBe(400);
    expect(setPixelRatio.mock.calls).toEqual([[0.85]]);
    expect(play(budget, 40, 400)).toBe(400);
    expect(setPixelRatio.mock.calls).toEqual([[0.85], [0.75]]);
  });

  it('halves the frame rate and then stops on devices that still cannot keep up', () => {
    const onFreeze = vi.fn();
    const budget = createRenderBudget({ basePixelRatio: 1, setPixelRatio: vi.fn(), onFreeze });
    play(budget, 100, 400);
    expect(onFreeze).toHaveBeenCalledTimes(1);
    expect(play(budget, 16, 50)).toBe(0);
  });

  it('ignores long pauses such as tab switches', () => {
    const setPixelRatio = vi.fn();
    const budget = createRenderBudget({ basePixelRatio: 1, setPixelRatio });
    play(budget, 5000, 400);
    expect(setPixelRatio).not.toHaveBeenCalled();
  });
});
