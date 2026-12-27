import { describe, expect, it } from 'vitest';
import { SnowPile } from './snowPile';

function rollBall(pile: SnowPile, from: number, to: number) {
  pile.grab(from);
  pile.rollTo(to);
  const x = pile.held!.x;
  return pile.place(x, pile.takeHeld()!);
}

describe('SnowPile', () => {
  it('grows a ball from the snow it rolls over', () => {
    const pile = new SnowPile(600);
    const before = pile.depthAt(200);
    pile.grab(150);
    pile.rollTo(300);
    expect(pile.held?.balls[0]?.radius).toBeGreaterThan(10);
    expect(pile.depthAt(200)).toBeLessThan(before);
  });

  it('stacks three touching balls into a snowman, largest at the bottom', () => {
    const pile = new SnowPile(600);
    expect(rollBall(pile, 100, 300)).toBe(false);
    expect(rollBall(pile, 400, 310)).toBe(false);
    expect(rollBall(pile, 480, 312)).toBe(true);
    expect(pile.stacks).toHaveLength(1);
    const radii = pile.stacks[0]!.balls.map((ball) => ball.radius);
    expect(radii).toEqual([...radii].sort((a, b) => b - a));
    // The head can be taken off again
    pile.grab(300);
    expect(pile.stacks[0]!.balls).toHaveLength(2);
    expect(pile.takeHeld()!.radius).toBe(radii[2]);
    expect(pile.held).toBeNull();
  });

  it('knocks snow and snowmen off, and lets new snow settle', () => {
    const pile = new SnowPile(600);
    rollBall(pile, 100, 300);
    expect(pile.knock(300)).toBeGreaterThan(0);
    expect(pile.stacks).toHaveLength(0);
    pile.knock(450);
    const cleared = pile.depthAt(450);
    expect(cleared).toBeLessThan(1);
    pile.addSnow(450, 2);
    expect(pile.depthAt(450)).toBeGreaterThan(cleared);
  });

  it('never piles higher than its limit or rolls past the card', () => {
    const pile = new SnowPile(320);
    for (let i = 0; i < 100; i += 1) pile.addSnow(160, 3);
    expect(pile.depthAt(160)).toBeLessThanOrEqual(13);
    pile.grab(160);
    pile.rollTo(900);
    expect(pile.held!.x).toBeLessThanOrEqual(320);
  });
});
