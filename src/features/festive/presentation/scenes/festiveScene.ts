import type { FestiveStyle } from '@/features/festive/domain/festiveTheme';
import { SnowPile, type Snowball, type SnowStack } from './snowPile';

/** Height of the drawing area above a card, and how far it overlaps the card's top edge. */
export const PILE_HEIGHT = 92;
export const PILE_OVERLAP = 4;

const FRAME_MS = 1000 / 30;
const SLOW_FRAME_MS = 26;
const FRAMES_PER_CHECK = 60;
/** How long the page is watched before any snow falls. */
const TRIAL_MS = 1000;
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

const COLORS: Record<Exclude<FestiveStyle, 'greeting'>, readonly string[]> = {
  snow: ['#ffffff', '#dfe9f5'],
  pongal: ['#ff8a1f', '#ffb52e', '#f45d12'],
  deepavali: ['#ffd27a', '#ff9d3c', '#fff1c9'],
};

export function createFestiveScene(
  sky: HTMLCanvasElement,
  style: Exclude<FestiveStyle, 'greeting'>,
) {
  const context = sky.getContext('2d');
  const surfaces = new Set<Surface>();
  const colors = COLORS[style];
  const flights = new Set<Flight>();
  let particles: Particle[] = [];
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

  const fill = () => {
    const count = Math.round(Math.min(70, (width * height) / 18000) * share);
    particles = Array.from({ length: count }, () => spawn(true));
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

  const paintSky = (seconds: number) => {
    if (!context) return;
    context.clearRect(0, 0, width, height);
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
      particles = particles.slice(0, Math.ceil(particles.length / 2));
      return;
    }
    falling = false;
    particles = particles.filter((particle) => particle.loose);
  };

  const start = () => {
    stop();
    if (!document.hidden) animate();
  };

  // A device that is already busy with the page itself never gets falling snow.
  let trial = 0;
  let trialStart = 0;
  let trialFrames = 0;
  const watch = (now: number) => {
    if (document.hidden) trialStart = 0;
    else if (!trialStart) {
      trialStart = now;
      trialFrames = 0;
    } else {
      trialFrames += 1;
      if (now - trialStart >= TRIAL_MS) {
        trial = 0;
        falling = Boolean(context) && (now - trialStart) / trialFrames <= SLOW_FRAME_MS;
        if (falling) {
          fill();
          animate();
        }
        return;
      }
    }
    trial = requestAnimationFrame(watch);
  };

  sky.hidden = true;
  resize();
  trial = requestAnimationFrame(watch);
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
    cancelAnimationFrame(trial);
    stop();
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
