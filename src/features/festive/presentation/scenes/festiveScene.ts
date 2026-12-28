import type { FestiveStyle } from '@/features/festive/domain/festiveTheme';
import { SnowPile, type Snowball, type SnowStack } from './snowPile';

/** Height of the drawing area above a card, and how far it overlaps the card's top edge. */
export const PILE_HEIGHT = 92;
export const PILE_OVERLAP = 4;

const FRAME_MS = 1000 / 60;
const SLOW_FRAME_MS = 45;
const FRAMES_PER_CHECK = 60;
const TAP_DISTANCE = 6;
/** Moving this far up lifts the ball off the card. */
const LIFT_DISTANCE = 20;
const GRAVITY = 1500;
const MAX_THROW = 1300;
/** A ball that lands faster than this bursts instead of settling. */
const BURST_SPEED = 950;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  /** Knocked-off snow disappears below the screen instead of starting again at the top. */
  loose: boolean;
}

/** A ball in the hand or in the air, in screen coordinates. */
interface Flight {
  ball: Snowball;
  x: number;
  y: number;
  vx: number;
  vy: number;
  carried: boolean;
}

interface Surface {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  pile: SnowPile;
  ratio: number;
  visible: boolean;
  dirty: boolean;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
}

const FIREWORK_COLORS = ['#ffd43b', '#ff9d3c', '#fff4a3', '#ff7029'] as const;

const COLORS: Record<Exclude<FestiveStyle, 'greeting'>, readonly string[]> = {
  snow: ['#ffffff', '#dfe9f5'],
  pongal: ['#ff8a1f', '#ffb52e', '#f45d12'],
  deepavali: ['#ffd27a', '#ff9d3c', '#fff1c9'],
  vesak: ['#fffdf5', '#f5c6d8', '#73924c', '#d8bb65', '#f8e4a0'],
};

interface VesakPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  phase: number;
  tone: string;
}

interface VesakBodhiLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  phase: number;
  fill: string;
  vein: string;
}

interface VesakGoldMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  sparkle: boolean;
}

export function createFestiveScene(
  sky: HTMLCanvasElement,
  style: Exclude<FestiveStyle, 'greeting'>,
) {
  const context = sky.getContext('2d');
  const surfaces = new Set<Surface>();
  const colors = COLORS[style];
  const flights = new Set<Flight>();
  let particles: Particle[] = [];
  let fireworks: FireworkSpark[] = [];
  let vesakPetals: VesakPetal[] = [];
  let vesakLeaves: VesakBodhiLeaf[] = [];
  let vesakMotes: VesakGoldMote[] = [];
  let nextFireworkIn = 0.6;
  let width = 0;
  let height = 0;
  let falling = false;
  let running = false;
  let share = 1;
  let frame = 0;
  let lastTick = 0;
  let lastFrame = 0;
  let slowSum = 0;
  let slowCount = 0;
  let ticks = 0;

  const spawn = (anywhere: boolean): Particle => ({
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -8,
    vx: (Math.random() - 0.5) * 14,
    vy: style === 'deepavali' ? 18 + Math.random() * 22 : 30 + Math.random() * 38,
    size: style === 'snow' ? 1.2 + Math.random() * 2.1 : 2 + Math.random() * 2.6,
    spin: Math.random() * Math.PI * 2,
    loose: false,
  });

  const resize = () => {
    // Phones change height while scrolling as the address bar hides; follow only real changes.
    if (window.innerWidth === width && window.innerHeight <= height) return;
    width = window.innerWidth;
    height = window.innerHeight;
    sky.width = width;
    sky.height = height;
    if (falling) fill();
  };

  const spawnVesakPetal = (anywhere: boolean): VesakPetal => {
    const mobile = width <= 768;
    return {
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -18 - Math.random() * 24,
      vx: (Math.random() - 0.5) * 14,
      vy: (mobile ? 22 : 28) + Math.random() * 20,
      size: (mobile ? 5.5 : 7.5) + Math.random() * (mobile ? 5 : 8.5),
      angle: Math.random() * Math.PI * 2,
      vAngle: (Math.random() - 0.5) * 0.9,
      phase: Math.random() * Math.PI * 2,
      tone: Math.random() < 0.28 ? '#f5c6d8' : Math.random() < 0.5 ? '#fff8e7' : '#fffdf5',
    };
  };

  const spawnVesakLeaf = (anywhere: boolean): VesakBodhiLeaf => {
    const mobile = width <= 768;
    const golden = Math.random() < 0.45;
    return {
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -26 - Math.random() * 30,
      vx: (Math.random() - 0.5) * 10,
      vy: (mobile ? 15 : 19) + Math.random() * 14,
      size: (mobile ? 9 : 12) + Math.random() * (mobile ? 4 : 6),
      angle: (Math.random() - 0.5) * 0.8,
      vAngle: (Math.random() - 0.5) * 0.45,
      phase: Math.random() * Math.PI * 2,
      fill: golden ? '#d8bb65' : '#73924c',
      vein: golden ? '#fff3c7' : '#a8c27c',
    };
  };

  const spawnVesakMote = (anywhere: boolean): VesakGoldMote => {
    const mobile = width <= 768;
    return {
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : height + 10 + Math.random() * 20,
      vx: (Math.random() - 0.5) * 8,
      vy: -(10 + Math.random() * 16),
      size: (mobile ? 1.1 : 1.3) + Math.random() * (mobile ? 1.6 : 2.3),
      phase: Math.random() * Math.PI * 2,
      sparkle: Math.random() < 0.26,
    };
  };

  const fill = () => {
    if (style === 'vesak') {
      const mobile = width <= 768;
      const tablet = width > 768 && width <= 1024;
      const petalCount = Math.max(4, Math.round((mobile ? 6 : tablet ? 9 : 14) * share));
      const leafCount = Math.max(2, Math.round((mobile ? 3 : tablet ? 4 : 6) * share));
      const moteCount = Math.max(4, Math.round((mobile ? 6 : tablet ? 10 : 16) * share));
      vesakPetals = Array.from({ length: petalCount }, () => spawnVesakPetal(true));
      vesakLeaves = Array.from({ length: leafCount }, () => spawnVesakLeaf(true));
      vesakMotes = Array.from({ length: moteCount }, () => spawnVesakMote(true));
      particles = [];
      return;
    }
    const maxParticles = width <= 800 ? 44 : 70;
    const count = Math.max(
      18,
      Math.round(Math.min(maxParticles, (width * height) / 14000) * share),
    );
    particles = Array.from({ length: count }, () => spawn(true));
    if (style === 'pongal') {
      const mobile = width <= 768;
      const moteCount = Math.max(5, Math.round((mobile ? 6 : 14) * share));
      vesakMotes = Array.from({ length: moteCount }, () => spawnVesakMote(true));
    }
  };

  const burst = (x: number, y: number, amount: number) => {
    for (let i = 0; i < amount && particles.length < 160; i += 1) {
      particles.push({
        x: x + (Math.random() - 0.5) * 44,
        y: y - Math.random() * 8,
        vx: (Math.random() - 0.5) * 120,
        vy: -30 - Math.random() * 70,
        size: 1.4 + Math.random() * 2.4,
        spin: 0,
        loose: true,
      });
    }
    animate();
  };

  const fly = (seconds: number, targets: { surface: Surface; rect: DOMRect }[]) => {
    for (const flight of flights) {
      if (flight.carried) continue;
      const { ball } = flight;
      const before = flight.y + ball.radius;
      flight.vy += GRAVITY * seconds;
      flight.x += flight.vx * seconds;
      flight.y += flight.vy * seconds;
      ball.angle += (flight.vx * seconds) / ball.radius;
      const after = flight.y + ball.radius;

      const hit = targets.find(({ rect }) => {
        const ground = rect.bottom - PILE_OVERLAP;
        const across = flight.x >= rect.left && flight.x <= rect.right;
        return across && flight.vy > 0 && before <= ground + 4 && after >= ground - 4;
      });
      if (hit) {
        flights.delete(flight);
        const { surface, rect } = hit;
        const x = flight.x - rect.left;
        const ground = rect.bottom - PILE_OVERLAP;
        if (Math.hypot(flight.vx, flight.vy) > BURST_SPEED) {
          surface.pile.addSnow(x, 5);
          burst(flight.x, ground - 6, 22);
        } else if (surface.pile.place(x, ball)) burst(flight.x, ground - 60, 24);
        surface.dirty = true;
      } else if (after > height + 60 || flight.x < -60 || flight.x > width + 60) {
        flights.delete(flight);
      }
    }
  };

  const spawnFirework = () => {
    const cx = width * (0.1 + Math.random() * 0.8);
    const cy = height * (0.12 + Math.random() * 0.36);
    const count = width <= 800 ? 16 : 22;
    const baseHue = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)]!;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
      const speed = (width <= 800 ? 64 : 92) + Math.random() * 68;
      fireworks.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: 1.05 + Math.random() * 0.45,
        size: 1.5 + Math.random() * 1.1,
        color: i % 3 === 0 ? '#fff9d6' : baseHue,
      });
    }
  };

  const paintVesakSky = (seconds: number) => {
    if (!context) return;
    const t = ticks * 0.016;
    const wind = Math.sin(t * 0.35) * 10 + Math.sin(t * 0.85) * 4;

    // 1. Rising golden light particles & subtle 4-point sparkles
    for (const mote of vesakMotes) {
      mote.x += (mote.vx + Math.sin(t * 0.7 + mote.phase) * 5) * seconds;
      mote.y += mote.vy * seconds;
      if (mote.y < -12) Object.assign(mote, spawnVesakMote(false));
      if (mote.x < -12) mote.x = width + 10;
      if (mote.x > width + 12) mote.x = -10;

      const edgeFade = Math.min(1, Math.min(mote.y / 60, (height - mote.y) / 60));
      const twinkle = 0.45 + 0.55 * Math.sin(t * 2.1 + mote.phase);
      const alpha = Math.max(0, edgeFade * twinkle * 0.72);
      if (alpha <= 0.02) continue;

      context.save();
      context.globalAlpha = alpha;
      context.fillStyle = '#fff3c7';
      context.shadowColor = '#f8e4a0';
      context.shadowBlur = mote.size * 3;

      if (mote.sparkle) {
        const r = mote.size * 1.9;
        context.beginPath();
        context.moveTo(mote.x, mote.y - r);
        context.quadraticCurveTo(mote.x, mote.y, mote.x + r, mote.y);
        context.quadraticCurveTo(mote.x, mote.y, mote.x, mote.y + r);
        context.quadraticCurveTo(mote.x, mote.y, mote.x - r, mote.y);
        context.quadraticCurveTo(mote.x, mote.y, mote.x, mote.y - r);
        context.fill();
      } else {
        context.beginPath();
        context.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    }

    // 2. Falling white & pale-pink lotus petals
    for (const petal of vesakPetals) {
      const flutter = Math.sin(t * 1.6 + petal.phase);
      petal.x += (petal.vx + wind * 0.65 + flutter * 14) * seconds;
      petal.y += petal.vy * seconds;
      petal.angle += (petal.vAngle + flutter * 0.35) * seconds;
      if (petal.y > height + 22) Object.assign(petal, spawnVesakPetal(false));
      if (petal.x < -24) petal.x = width + 18;
      if (petal.x > width + 24) petal.x = -18;

      const fadeIn = Math.min(1, (petal.y + 18) / 70);
      const fadeOut = Math.min(1, (height + 22 - petal.y) / 90);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut) * 0.82);
      if (alpha <= 0.02) continue;

      const s = petal.size;
      const tilt = 0.58 + 0.42 * Math.abs(Math.cos(t * 1.4 + petal.phase));
      context.save();
      context.translate(petal.x, petal.y);
      context.rotate(petal.angle);
      context.scale(1, tilt);
      context.globalAlpha = alpha;
      context.fillStyle = petal.tone;
      context.strokeStyle = 'rgba(230, 182, 83, 0.35)';
      context.lineWidth = 0.6;
      context.beginPath();
      // Elongated curved lotus petal silhouette
      context.moveTo(0, -s);
      context.bezierCurveTo(s * 0.56, -s * 0.48, s * 0.46, s * 0.48, 0, s * 0.85);
      context.bezierCurveTo(-s * 0.46, s * 0.48, -s * 0.56, -s * 0.48, 0, -s);
      context.closePath();
      context.fill();
      context.stroke();
      context.restore();
    }

    // 3. Floating heart-shaped Bodhi leaves (බෝ කොළ) with tapered drip-tip
    for (const leaf of vesakLeaves) {
      const sway = Math.sin(t * 0.95 + leaf.phase);
      leaf.x += (leaf.vx + wind * 0.5 + sway * 18) * seconds;
      leaf.y += leaf.vy * seconds;
      leaf.angle += (leaf.vAngle + sway * 0.22) * seconds;
      if (leaf.y > height + 32) Object.assign(leaf, spawnVesakLeaf(false));
      if (leaf.x < -30) leaf.x = width + 24;
      if (leaf.x > width + 30) leaf.x = -24;

      const fadeIn = Math.min(1, (leaf.y + 26) / 80);
      const fadeOut = Math.min(1, (height + 32 - leaf.y) / 100);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut) * 0.72);
      if (alpha <= 0.02) continue;

      const s = leaf.size;
      const flutterScale = 0.72 + 0.28 * Math.cos(t * 1.1 + leaf.phase);
      context.save();
      context.translate(leaf.x, leaf.y);
      context.rotate(leaf.angle);
      context.scale(flutterScale, 1);
      context.globalAlpha = alpha;
      context.fillStyle = leaf.fill;
      context.beginPath();
      // Authentic heart-shaped Bodhi leaf with elongated narrow tip
      context.moveTo(0, -s * 0.62);
      context.bezierCurveTo(s * 0.52, -s * 1.05, s * 1.02, -s * 0.35, s * 0.55, s * 0.35);
      context.bezierCurveTo(s * 0.22, s * 0.75, s * 0.06, s * 1.05, 0, s * 1.38);
      context.bezierCurveTo(-s * 0.06, s * 1.05, -s * 0.22, s * 0.75, -s * 0.55, s * 0.35);
      context.bezierCurveTo(-s * 1.02, -s * 0.35, -s * 0.52, -s * 1.05, 0, -s * 0.62);
      context.closePath();
      context.fill();

      // Fine midrib & delicate lateral veins
      context.strokeStyle = leaf.vein;
      context.lineWidth = 0.65;
      context.beginPath();
      context.moveTo(0, -s * 0.58);
      context.lineTo(0, s * 1.15);
      context.moveTo(0, -s * 0.15);
      context.lineTo(s * 0.38, -s * 0.32);
      context.moveTo(0, -s * 0.15);
      context.lineTo(-s * 0.38, -s * 0.32);
      context.moveTo(0, s * 0.22);
      context.lineTo(s * 0.32, s * 0.08);
      context.moveTo(0, s * 0.22);
      context.lineTo(-s * 0.32, s * 0.08);
      context.stroke();
      context.restore();
    }
    context.globalAlpha = 1;
  };

  const paintSky = (seconds: number) => {
    if (!context) return;
    context.clearRect(0, 0, width, height);
    if (style === 'vesak') {
      paintVesakSky(seconds);
      return;
    }
    const targets = [...surfaces]
      .filter((surface) => surface.visible)
      .map((surface) => ({ surface, rect: surface.canvas.getBoundingClientRect() }));

    fly(seconds, targets);

    particles = particles.filter((particle) => {
      if (particle.loose) particle.vy += 340 * seconds;
      const previous = particle.y;
      particle.x += (particle.vx + Math.sin(ticks * 0.03 + particle.spin) * 9) * seconds;
      particle.y += particle.vy * seconds;

      if (style === 'snow' && !particle.loose) {
        const landed = targets.find(({ surface, rect }) => {
          if (particle.x < rect.left || particle.x > rect.right) return false;
          const top = rect.bottom - PILE_OVERLAP - surface.pile.depthAt(particle.x - rect.left);
          return previous <= top + 6 && particle.y >= top;
        });
        if (landed) {
          landed.surface.pile.addSnow(particle.x - landed.rect.left, 1.6);
          landed.surface.dirty = true;
          Object.assign(particle, spawn(false));
        }
      }
      if (particle.y > height + 8) {
        if (particle.loose) return false;
        Object.assign(particle, spawn(false));
      }
      return true;
    });

    colors.forEach((color, tone) => {
      context.fillStyle = color;
      context.globalAlpha = style === 'snow' ? 0.8 - tone * 0.25 : 0.75;
      context.beginPath();
      particles.forEach((particle, index) => {
        if (index % colors.length !== tone) return;
        const { x, y, size } = particle;
        if (style === 'pongal') {
          const turn = ticks * 0.04 + particle.spin;
          context.moveTo(x + size * 1.7 * Math.cos(turn), y + size * 1.7 * Math.sin(turn));
          context.ellipse(x, y, size * 1.7, size * 0.8, turn, 0, Math.PI * 2);
          return;
        }
        const flicker = style === 'deepavali' ? 0.5 + 0.5 * Math.sin(ticks * 0.2 + index) : 1;
        const radius = style === 'deepavali' ? 0.8 + size * 0.6 * flicker : size;
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, Math.PI * 2);
      });
      context.fill();
    });
    context.globalAlpha = 1;

    if (style === 'pongal') {
      const t = ticks * 0.016;
      for (const mote of vesakMotes) {
        mote.x += (mote.vx + Math.sin(t * 0.65 + mote.phase) * 5) * seconds;
        mote.y += mote.vy * seconds;
        if (mote.y < -12) Object.assign(mote, spawnVesakMote(false));
        if (mote.x < -12) mote.x = width + 10;
        if (mote.x > width + 12) mote.x = -10;
        const edgeFade = Math.min(1, Math.min(mote.y / 60, (height - mote.y) / 60));
        const twinkle = 0.45 + 0.55 * Math.sin(t * 2.2 + mote.phase);
        const alpha = Math.max(0, edgeFade * twinkle * 0.68);
        if (alpha <= 0.02) continue;
        context.save();
        context.globalAlpha = alpha;
        context.fillStyle = '#fff3c7';
        context.shadowColor = '#ffd978';
        context.shadowBlur = mote.size * 3;
        context.beginPath();
        context.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      context.globalAlpha = 1;
    }

    if (style === 'deepavali') {
      nextFireworkIn -= seconds;
      if (nextFireworkIn <= 0 && fireworks.length < 48) {
        spawnFirework();
        nextFireworkIn = 1.8 + Math.random() * 1.2;
      }
      fireworks = fireworks.filter((spark) => {
        spark.age += seconds;
        if (spark.age >= spark.life) return false;
        const drag = Math.exp(-2.0 * seconds);
        spark.vx *= drag;
        spark.vy = spark.vy * drag + 48 * seconds;
        spark.x += spark.vx * seconds;
        spark.y += spark.vy * seconds;
        const tailX = spark.x - spark.vx * 0.045;
        const tailY = spark.y - spark.vy * 0.045;
        const progress = spark.age / spark.life;
        const alpha =
          progress < 0.16 ? progress / 0.16 : Math.pow(1 - (progress - 0.16) / 0.84, 1.4);
        context.strokeStyle = spark.color;
        context.fillStyle = spark.color;
        context.globalAlpha = Math.max(0, alpha * 0.92);
        context.lineWidth = spark.size;
        context.lineCap = 'round';
        context.beginPath();
        context.moveTo(tailX, tailY);
        context.lineTo(spark.x, spark.y);
        context.stroke();
        context.beginPath();
        context.arc(spark.x, spark.y, spark.size * 0.85, 0, Math.PI * 2);
        context.fill();
        return true;
      });
      context.globalAlpha = 1;
    }

    for (const { ball, x, y } of flights) {
      paintStack(context, { x, balls: [ball] }, y + ball.radius);
    }
  };

  const paintSurface = (surface: Surface) => {
    const { context: pen, pile, ratio } = surface;
    const base = PILE_HEIGHT;
    const ground = base - PILE_OVERLAP;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, pile.width, base);

    const snow = pen.createLinearGradient(0, ground - 14, 0, base);
    snow.addColorStop(0, '#ffffff');
    snow.addColorStop(1, '#c3d0e2');
    pen.fillStyle = snow;
    pen.beginPath();
    pen.moveTo(0, ground);
    for (let x = 0; x <= pile.width; x += 6) pen.lineTo(x, ground - pile.depthAt(x));
    pen.lineTo(pile.width, ground);
    // The lower edge hangs slightly over the card.
    for (let x = pile.width; x >= 0; x -= 12) {
      const hang = Math.min(PILE_OVERLAP - 1, pile.depthAt(x) * 0.3);
      pen.lineTo(x, ground + hang * (0.6 + 0.4 * Math.sin(x * 0.09)));
    }
    pen.closePath();
    pen.fill();

    for (const stack of pile.stacks) paintStack(pen, stack, ground - pile.depthAt(stack.x) + 3);
    if (pile.held) paintStack(pen, pile.held, ground - 1);
    surface.dirty = false;
  };

  /** Without falling snow nothing runs by itself; a card is drawn only after someone touches it. */
  const paintSoon = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      for (const surface of surfaces) if (surface.dirty) paintSurface(surface);
    });
  };

  /** Runs the sky for a thrown ball or knocked-off snow, also where snow does not fall. */
  const animate = () => {
    if (running) return;
    cancelAnimationFrame(frame);
    running = true;
    sky.hidden = false;
    lastFrame = lastTick = performance.now();
    slowSum = slowCount = 0;
    frame = requestAnimationFrame(tick);
  };

  const tick = (now: number) => {
    if (!falling && flights.size === 0 && particles.length === 0) {
      stop();
      context?.clearRect(0, 0, width, height);
      paintSoon();
      return;
    }
    frame = requestAnimationFrame(tick);
    const delta = now - lastFrame;
    lastFrame = now;
    // Snow is the first thing to give up when the page needs the time.
    if (falling && delta < 250) {
      slowSum += delta;
      slowCount += 1;
      if (slowCount === FRAMES_PER_CHECK) {
        const slow = slowSum / slowCount > SLOW_FRAME_MS;
        slowSum = 0;
        slowCount = 0;
        if (slow) lighten();
      }
    }
    if (now - lastTick < FRAME_MS - 2) return;
    const seconds = Math.min(0.06, (now - lastTick) / 1000);
    lastTick = now;
    ticks += 1;
    paintSky(seconds);
    for (const surface of surfaces) {
      if (!surface.visible) continue;
      if (falling && ticks % 5 === 0) {
        surface.pile.addSnow(Math.random() * surface.pile.width, 1.1);
        surface.dirty = true;
      }
      if (surface.dirty) paintSurface(surface);
    }
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    running = false;
    // An idle full-screen canvas still costs the graphics card time on every frame.
    sky.hidden = true;
  };

  const lighten = () => {
    if (share > 0.5) {
      share = 0.5;
      particles = particles.slice(0, Math.max(16, Math.ceil(particles.length / 2)));
    }
  };

  const start = () => {
    stop();
    if (!document.hidden && (falling || flights.size > 0 || particles.length > 0)) animate();
  };

  sky.hidden = true;
  resize();
  falling = Boolean(context);
  if (falling) {
    fill();
    if (!document.hidden) animate();
  }
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', start);

  /** Lets snow settle on a card. `handle` is the strip above the card that reacts to touch. */
  const addSurface = (canvas: HTMLCanvasElement, handle: HTMLElement, onPlay: () => void) => {
    const pen = canvas.getContext('2d');
    if (!pen) return () => {};
    const ratio = Math.min(1.5, window.devicePixelRatio || 1);
    const measure = () => {
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(PILE_HEIGHT * ratio);
      return new SnowPile(canvas.clientWidth);
    };
    const surface: Surface = {
      canvas,
      context: pen,
      pile: measure(),
      ratio,
      visible: false,
      dirty: true,
    };
    surfaces.add(surface);
    paintSoon();

    const seen = new IntersectionObserver(([entry]) => {
      surface.visible = Boolean(entry?.isIntersecting);
    });
    seen.observe(canvas);
    const sized = new ResizeObserver(() => {
      if (Math.abs(canvas.clientWidth - surface.pile.width) < 2) return;
      surface.pile = measure();
      surface.dirty = true;
      paintSoon();
    });
    sized.observe(canvas);

    let press: {
      id: number;
      x: number;
      y: number;
      rolling: boolean;
      flight: Flight | null;
      time: number;
    } | null = null;
    const local = (event: MouseEvent | Touch) =>
      event.clientX - canvas.getBoundingClientRect().left;

    // A finger on a ball picks it up; anywhere else an up or down swipe scrolls the page.
    const touch = (event: TouchEvent) => {
      const point = event.touches[0];
      if (point && surface.pile.hasBallNear(local(point))) event.preventDefault();
    };
    const down = (event: PointerEvent) => {
      if (press || event.button !== 0) return;
      press = {
        id: event.pointerId,
        x: local(event),
        y: event.clientY,
        rolling: false,
        flight: null,
        time: event.timeStamp,
      };
      handle.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!press || press.id !== event.pointerId) return;
      // The card must not tilt under the hand.
      event.stopPropagation();
      const x = local(event);
      if (press.flight) {
        const { flight } = press;
        const seconds = Math.max(0.004, (event.timeStamp - press.time) / 1000);
        const blend = (old: number, next: number) =>
          Math.max(-MAX_THROW, Math.min(MAX_THROW, old * 0.6 + next * 0.4));
        flight.vx = blend(flight.vx, (event.clientX - flight.x) / seconds);
        flight.vy = blend(flight.vy, (event.clientY - flight.y) / seconds);
        flight.x = event.clientX;
        flight.y = event.clientY;
        press.time = event.timeStamp;
        return;
      }
      const lifted = press.y - event.clientY > LIFT_DISTANCE;
      if (!press.rolling) {
        const sideways = Math.abs(x - press.x) >= TAP_DISTANCE;
        // A finger moving up from loose snow is scrolling the page, not lifting a ball.
        const liftable = event.pointerType !== 'touch' || surface.pile.hasBallNear(press.x);
        if (!sideways && !(lifted && liftable)) return;
        surface.pile.grab(press.x);
        press.rolling = true;
      }
      if (!lifted) surface.pile.rollTo(x);
      const overEdge = x < -2 || x > surface.pile.width + 2;
      if (lifted || overEdge) {
        const ball = surface.pile.takeHeld();
        if (ball) {
          const flight: Flight = {
            ball,
            x: event.clientX,
            y: overEdge && !lifted ? surfaceGround() - ball.radius : event.clientY,
            vx: overEdge && !lifted ? Math.sign(x) * 110 : 0,
            vy: 0,
            carried: lifted,
          };
          flights.add(flight);
          if (lifted) {
            press.flight = flight;
            press.time = event.timeStamp;
          } else press = null;
          animate();
          onPlay();
        }
      }
      surface.dirty = true;
      paintSoon();
    };
    const surfaceGround = () => canvas.getBoundingClientRect().bottom - PILE_OVERLAP;
    const up = (event: PointerEvent) => {
      if (!press || press.id !== event.pointerId) return;
      const { x, rolling, flight, time } = press;
      press = null;
      if (flight) {
        flight.carried = false;
        // Holding still before letting go drops the ball instead of throwing it.
        if (event.timeStamp - time > 90) flight.vx = flight.vy = 0;
        return;
      }
      const { left } = canvas.getBoundingClientRect();
      const ground = surfaceGround();
      if (rolling) {
        const place = surface.pile.held?.x ?? x;
        const ball = surface.pile.takeHeld();
        if (ball && surface.pile.place(place, ball)) burst(left + place, ground - 60, 24);
        onPlay();
      } else if (event.type === 'pointerup') {
        burst(left + x, ground - 6, Math.round(surface.pile.knock(x)));
        onPlay();
      }
      surface.dirty = true;
      paintSoon();
    };
    handle.addEventListener('touchstart', touch, { passive: false });
    handle.addEventListener('pointerdown', down);
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);

    return () => {
      surfaces.delete(surface);
      seen.disconnect();
      sized.disconnect();
      if (press?.flight) press.flight.carried = false;
      handle.removeEventListener('touchstart', touch);
      handle.removeEventListener('pointerdown', down);
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
    };
  };

  const destroy = () => {
    stop();
    fireworks = [];
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', start);
    surfaces.clear();
  };

  return { addSurface, destroy };
}

export type FestiveScene = ReturnType<typeof createFestiveScene>;

function dot(pen: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.fill();
}

function paintStack(pen: CanvasRenderingContext2D, stack: SnowStack, ground: number) {
  const { x, balls } = stack;
  let bottom = ground;
  const centers = balls.map(({ radius }) => {
    const y = bottom - radius;
    bottom -= radius * 1.72;
    return y;
  });
  const snowman = balls.length === 3;

  if (snowman) {
    const arm = centers[1]!;
    pen.strokeStyle = '#8a5a3a';
    pen.lineWidth = 2;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(x - 8, arm);
    pen.lineTo(x - 25, arm - 9);
    pen.moveTo(x + 8, arm);
    pen.lineTo(x + 25, arm - 9);
    pen.stroke();
  }

  balls.forEach(({ radius, angle }, level) => {
    const y = centers[level]!;
    const shade = pen.createRadialGradient(
      x - radius * 0.35,
      y - radius * 0.4,
      radius * 0.2,
      x,
      y,
      radius,
    );
    shade.addColorStop(0, '#ffffff');
    shade.addColorStop(0.65, '#eaf0f8');
    shade.addColorStop(1, '#aebfd6');
    pen.fillStyle = shade;
    pen.beginPath();
    pen.arc(x, y, radius, 0, Math.PI * 2);
    pen.fill();
    if (snowman) return;
    // Small marks turn with the ball, so it looks like it is rolling.
    for (const turn of [0, 2.2, 4.1]) {
      const reach = radius * 0.58;
      dot(
        pen,
        x + Math.cos(angle + turn) * reach,
        y + Math.sin(angle + turn) * reach,
        radius * 0.1,
        '#b9c8dc',
      );
    }
  });

  if (!snowman) return;
  const face = centers[2]!;
  const size = balls[2]!.radius;
  dot(pen, x - size * 0.34, face - size * 0.2, 1.3, '#15151a');
  dot(pen, x + size * 0.34, face - size * 0.2, 1.3, '#15151a');
  pen.fillStyle = '#fa3002';
  pen.beginPath();
  pen.moveTo(x, face);
  pen.lineTo(x + size * 1.05, face + size * 0.3);
  pen.lineTo(x, face + size * 0.42);
  pen.fill();
  dot(pen, x, centers[1]! - 3, 1.4, '#15151a');
  dot(pen, x, centers[1]! + 4, 1.4, '#15151a');
  pen.fillStyle = '#fa3002';
  pen.fillRect(x - size * 0.8, face + size * 0.72, size * 1.6, 3.2);
}
