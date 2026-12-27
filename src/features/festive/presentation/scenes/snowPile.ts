export interface Snowball {
  radius: number;
  angle: number;
}

/** One ball, or up to three stacked into a snowman. Largest ball first. */
export interface SnowStack {
  x: number;
  balls: Snowball[];
}

const COLUMN = 3;
const MAX_DEPTH = 13;
const START_RADIUS = 5;
/** Largest radius for the bottom, middle and top ball, so a snowman fits above a card. */
const MAX_RADIUS = [17, 13, 9.5];
const MAX_STACKS = 5;
const SNOW_TO_BALL = 0.32;

/** The snow lying on one card: its depth across the card and the balls rolled from it. */
export class SnowPile {
  readonly stacks: SnowStack[] = [];
  held: SnowStack | null = null;
  private depth: Float32Array;

  constructor(readonly width: number) {
    this.depth = new Float32Array(Math.max(2, Math.ceil(width / COLUMN) + 1));
    for (let i = 0; i < this.depth.length; i += 1) {
      const wave = 6 + Math.sin(i * 0.11) * 1.8 + Math.sin(i * 0.043 + 2) * 2;
      this.depth[i] = Math.min(wave, this.limit(i));
    }
  }

  private limit(index: number) {
    const edge = Math.min(index, this.depth.length - 1 - index) * COLUMN;
    return MAX_DEPTH * Math.min(1, edge / 26);
  }

  depthAt(x: number) {
    const index = Math.min(this.depth.length - 1, Math.max(0, Math.round(x / COLUMN)));
    return this.depth[index] ?? 0;
  }

  addSnow(x: number, amount: number) {
    const center = Math.round(x / COLUMN);
    for (let offset = -4; offset <= 4; offset += 1) {
      const index = center + offset;
      if (index < 0 || index >= this.depth.length) continue;
      const share = amount * (1 - Math.abs(offset) / 5);
      this.depth[index] = Math.min(this.limit(index), (this.depth[index] ?? 0) + share);
    }
  }

  /** Knocks snow, or a whole snowman, off the card. Returns how much fell. */
  knock(x: number): number {
    const hit = this.stackNear(x);
    if (hit) {
      this.stacks.splice(this.stacks.indexOf(hit), 1);
      return 30;
    }
    let fallen = 0;
    const reach = 34 / COLUMN;
    const center = Math.round(x / COLUMN);
    for (let index = Math.ceil(center - reach); index <= center + reach; index += 1) {
      const depth = this.depth[index];
      if (depth === undefined) continue;
      const taken = depth * (1 - (Math.abs(index - center) / reach) ** 2) * 0.95;
      this.depth[index] = depth - taken;
      fallen += taken;
    }
    return Math.min(26, fallen / 4);
  }

  /** Picks up the top ball near the pointer, or starts a new one. */
  grab(x: number) {
    const near = this.stackNear(x);
    if (near) {
      const ball = near.balls.pop();
      if (near.balls.length === 0) this.stacks.splice(this.stacks.indexOf(near), 1);
      if (ball) this.held = { x, balls: [ball] };
      return;
    }
    this.held = { x, balls: [{ radius: START_RADIUS, angle: 0 }] };
  }

  rollTo(target: number) {
    const held = this.held;
    const ball = held?.balls[0];
    if (!held || !ball) return;
    const x = Math.min(this.width, Math.max(0, target));
    const direction = Math.sign(x - held.x);
    while (Math.abs(x - held.x) >= COLUMN) {
      held.x += direction * COLUMN;
      ball.angle += (direction * COLUMN) / ball.radius;
      const index = Math.round(held.x / COLUMN);
      const depth = this.depth[index] ?? 0;
      const taken = Math.max(0, depth - 1);
      this.depth[index] = depth - taken;
      const area = taken * COLUMN * SNOW_TO_BALL;
      ball.radius = Math.min(MAX_RADIUS[0]!, Math.sqrt(ball.radius ** 2 + area));
    }
  }

  /** Takes the held ball off the card, to be carried, thrown or dropped. */
  takeHeld(): Snowball | null {
    const ball = this.held?.balls[0] ?? null;
    this.held = null;
    return ball;
  }

  /** Sets a ball down, on top of another one when they touch. Returns true for a new snowman. */
  place(at: number, ball: Snowball): boolean {
    const x = Math.min(this.width - 14, Math.max(14, at));
    const base = this.stacks.find(
      (stack) =>
        stack.balls.length < 3 &&
        Math.abs(stack.x - x) < (stack.balls[0]?.radius ?? 0) + ball.radius + 4,
    );
    if (!base) {
      if (this.stacks.length >= MAX_STACKS) this.stacks.shift();
      this.stacks.push({ x, balls: [ball] });
      return false;
    }
    base.balls.push(ball);
    base.balls.sort((a, b) => b.radius - a.radius);
    base.balls.forEach((item, level) => {
      item.radius = Math.min(item.radius, MAX_RADIUS[level]!);
      item.angle = 0;
    });
    return base.balls.length === 3;
  }

  hasBallNear(x: number) {
    return Boolean(this.stackNear(x));
  }

  private stackNear(x: number) {
    return this.stacks.find((stack) => Math.abs(stack.x - x) <= (stack.balls[0]?.radius ?? 0) + 5);
  }
}
