'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { DEFAULT_CHRISTMAS_BANNER_TEXT } from '@/features/festive/domain/festiveTheme';
import { cn } from '@/shared/lib/cn';
import styles from './FestiveAnnouncementBar.module.css';

type OrnamentKind = 'bauble' | 'finial';
type VisibilityTier = 'primary' | 'secondary' | 'mid' | 'inner';

interface OrnamentSpec {
  id: string;
  kind: OrnamentKind;
  xPercent: number;
  stringLength: number;
  size: number;
  baseAngle: number;
  windScale: number;
  phase: number;
  damping: number;
  tier: VisibilityTier;
}

// Balanced left and right ornament clusters matching the reference screenshot proportions.
const ORNAMENTS: readonly OrnamentSpec[] = [
  {
    id: 'left-1',
    kind: 'bauble',
    xPercent: 3.1,
    stringLength: 18,
    size: 24,
    baseAngle: 0.015,
    windScale: 0.92,
    phase: 0.0,
    damping: 0.58,
    tier: 'primary',
  },
  {
    id: 'left-2',
    kind: 'finial',
    xPercent: 7.0,
    stringLength: 27,
    size: 24,
    baseAngle: -0.02,
    windScale: 1.12,
    phase: 1.15,
    damping: 0.52,
    tier: 'secondary',
  },
  {
    id: 'left-3',
    kind: 'finial',
    xPercent: 10.6,
    stringLength: 14,
    size: 23,
    baseAngle: 0.012,
    windScale: 0.85,
    phase: 2.3,
    damping: 0.62,
    tier: 'mid',
  },
  {
    id: 'left-4',
    kind: 'bauble',
    xPercent: 13.7,
    stringLength: 23,
    size: 24,
    baseAngle: 0.025,
    windScale: 1.04,
    phase: 3.4,
    damping: 0.54,
    tier: 'inner',
  },
  {
    id: 'right-1',
    kind: 'bauble',
    xPercent: 86.3,
    stringLength: 23,
    size: 24,
    baseAngle: -0.022,
    windScale: 1.02,
    phase: 0.7,
    damping: 0.55,
    tier: 'inner',
  },
  {
    id: 'right-2',
    kind: 'finial',
    xPercent: 89.8,
    stringLength: 13,
    size: 23,
    baseAngle: 0.016,
    windScale: 0.86,
    phase: 1.9,
    damping: 0.61,
    tier: 'mid',
  },
  {
    id: 'right-3',
    kind: 'finial',
    xPercent: 93.4,
    stringLength: 27,
    size: 24,
    baseAngle: -0.018,
    windScale: 1.14,
    phase: 2.85,
    damping: 0.51,
    tier: 'secondary',
  },
  {
    id: 'right-4',
    kind: 'bauble',
    xPercent: 96.7,
    stringLength: 16,
    size: 24,
    baseAngle: -0.014,
    windScale: 0.94,
    phase: 4.1,
    damping: 0.57,
    tier: 'primary',
  },
];

interface FairyLight {
  x: string;
  y: string;
  size: string;
  dur: string;
  delay: string;
}

const FAIRY_LIGHTS: readonly FairyLight[] = [
  { x: '5.2%', y: '7px', size: '4px', dur: '4.2s', delay: '0s' },
  { x: '15.8%', y: '10px', size: '3.5px', dur: '5.1s', delay: '1.1s' },
  { x: '24.5%', y: '6px', size: '3px', dur: '4.6s', delay: '2.2s' },
  { x: '75.5%', y: '6px', size: '3px', dur: '4.8s', delay: '0.6s' },
  { x: '84.2%', y: '10px', size: '3.5px', dur: '5.3s', delay: '1.7s' },
  { x: '94.8%', y: '7px', size: '4px', dur: '4.0s', delay: '2.6s' },
];

const TIER_CLASS: Record<VisibilityTier, string | undefined> = {
  primary: undefined,
  secondary: styles.ornamentSecondary,
  mid: styles.ornamentMid,
  inner: styles.ornamentInner,
};

function getOrnamentLeft(spec: OrnamentSpec): string {
  if (spec.id === 'left-1') return 'clamp(22px, 3.1%, 48px)';
  if (spec.id === 'right-4') return 'calc(100% - clamp(22px, 3.1%, 48px))';
  return `${spec.xPercent}%`;
}

function OrnamentArtwork({ spec }: { spec: OrnamentSpec }) {
  const { kind, stringLength, size } = spec;
  const cx = 16;
  const capTop = stringLength;

  if (kind === 'bauble') {
    const r = size * 0.48;
    const cy = capTop + 3.5 + r;
    const totalH = cy + r + 2;
    return (
      <svg
        className={styles.ornamentSvg}
        width="32"
        height={Math.ceil(totalH)}
        viewBox={`0 0 32 ${Math.ceil(totalH)}`}
        aria-hidden="true"
      >
        {/* Champagne-gold hanging thread */}
        <line x1={cx} y1="0" x2={cx} y2={capTop} stroke="#D9CCA0" strokeWidth="1.5" />
        {/* Ornament cap */}
        <rect x={cx - 2.6} y={capTop} width="5.2" height="3.8" rx="1.2" fill="#E8D9A5" />
        {/* Warm champagne bauble body */}
        <circle cx={cx} cy={cy} r={r} fill="#F4E7C3" />
        {/* Subtle top-left specular sheen */}
        <circle cx={cx - r * 0.32} cy={cy - r * 0.34} r={r * 0.24} fill="#FFFDF5" opacity="0.55" />
        {/* Warm gold 8-point starburst emblem matching the reference */}
        <g
          transform={`translate(${cx} ${cy})`}
          stroke="#E59A23"
          strokeWidth="1.65"
          strokeLinecap="round"
        >
          <line x1="0" y1={-r * 0.56} x2="0" y2={r * 0.56} />
          <line x1={-r * 0.56} y1="0" x2={r * 0.56} y2="0" />
          <line x1={-r * 0.4} y1={-r * 0.4} x2={r * 0.4} y2={r * 0.4} />
          <line x1={-r * 0.4} y1={r * 0.4} x2={r * 0.4} y2={-r * 0.4} />
        </g>
        <circle cx={cx} cy={cy} r="1.5" fill="#F2B441" />
      </svg>
    );
  }

  // Red teardrop/finial ornament with champagne zig-zag detail matching the reference
  const topY = capTop + 3.6;
  const midY = topY + 12;
  const botY = topY + 25;
  const totalH = botY + 2;
  return (
    <svg
      className={styles.ornamentSvg}
      width="32"
      height={Math.ceil(totalH)}
      viewBox={`0 0 32 ${Math.ceil(totalH)}`}
      aria-hidden="true"
    >
      {/* Champagne-gold hanging thread */}
      <line x1={cx} y1="0" x2={cx} y2={capTop} stroke="#D9CCA0" strokeWidth="1.5" />
      {/* Ornament cap */}
      <rect x={cx - 2.6} y={capTop} width="5.2" height="3.8" rx="1.2" fill="#E8D9A5" />
      {/* Sculpted crimson teardrop body */}
      <path
        d={`M ${cx} ${topY} C ${cx + 9.2} ${topY + 3.5}, ${cx + 9.5} ${midY + 4.5}, ${cx} ${botY} C ${cx - 9.5} ${midY + 4.5}, ${cx - 9.2} ${topY + 3.5}, ${cx} ${topY} Z`}
        fill="#D83B25"
      />
      {/* Subtle curved highlight on left cheek */}
      <path
        d={`M ${cx - 2.4} ${topY + 3.2} C ${cx - 5.2} ${topY + 5.6}, ${cx - 5.4} ${midY - 0.5}, ${cx - 3.6} ${midY + 2.4}`}
        fill="none"
        stroke="#F5EAC5"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.34"
      />
      {/* Cream zig-zag festive band */}
      <path
        d={`M ${cx - 6.6} ${midY + 0.5} L ${cx - 3.3} ${midY - 2.4} L ${cx} ${midY + 0.8} L ${cx + 3.3} ${midY - 2.4} L ${cx + 6.6} ${midY + 0.5}`}
        fill="none"
        stroke="#F5EAC5"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export interface FestiveAnnouncementBarProps {
  message?: string;
}

export function FestiveAnnouncementBar({ message }: FestiveAnnouncementBarProps) {
  const displayMessage = message?.trim() || DEFAULT_CHRISTMAS_BANNER_TEXT;
  const barRef = useRef<HTMLDivElement>(null);
  const ornamentRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = ORNAMENTS.length;
    const angles = new Float32Array(count);
    const velocities = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      angles[i] = ORNAMENTS[i].baseAngle + (i % 2 === 0 ? 0.065 : -0.065);
      velocities[i] = (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.06);
      const el = ornamentRefs.current[i];
      if (el) {
        el.style.transform = `rotate(${angles[i].toFixed(4)}rad)`;
      }
    }

    if (reducedMotion) return;

    let lastPointerX: number | null = null;
    let lastPointerTime = 0;
    let barRect = bar.getBoundingClientRect();

    const refreshRect = () => {
      barRect = bar.getBoundingClientRect();
    };

    const applyPointerImpulse = (clientX: number, strengthScale: number) => {
      const now = performance.now();
      const dt = Math.max(8, now - lastPointerTime);
      const vx = lastPointerX === null ? 0 : (clientX - lastPointerX) / dt;
      lastPointerX = clientX;
      lastPointerTime = now;
      if (Math.abs(vx) < 0.02 || barRect.width <= 0) return;

      const relX = clientX - barRect.left;
      const clampedVx = Math.max(-1.8, Math.min(1.8, vx));

      for (let i = 0; i < count; i++) {
        const ornX = (ORNAMENTS[i].xPercent / 100) * barRect.width;
        const dist = Math.abs(relX - ornX);
        if (dist < 96) {
          const proximity = 1 - dist / 96;
          // Pushing a hanging ornament sideways imparts angular velocity in the opposite rotation sign
          velocities[i] += -clampedVx * proximity * proximity * strengthScale;
        }
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        applyPointerImpulse(event.clientX, 0.24);
      } else {
        applyPointerImpulse(event.clientX, 0.36);
      }
    };

    const onPointerLeave = () => {
      lastPointerX = null;
    };

    bar.addEventListener('pointerenter', refreshRect, { passive: true });
    bar.addEventListener('pointermove', onPointerMove, { passive: true });
    bar.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('resize', refreshRect, { passive: true });

    let rafId = 0;
    let visible = true;
    let lastTime = performance.now();
    let elapsed = 0;

    // Gravity constant tuned for graceful, clearly visible automatic pendulum swing
    const GRAVITY = 210;
    const MAX_ANGLE = 0.32;

    const step = (now: number) => {
      if (!visible || document.hidden) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(step);
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      // Multi-frequency organic environmental breeze so ornaments continuously sway together
      const sharedBreeze =
        Math.sin(elapsed * 0.85) * 0.065 +
        Math.sin(elapsed * 1.65 + 0.9) * 0.035 +
        Math.pow(Math.max(0, Math.sin(elapsed * 0.34)), 3) * 0.055;

      for (let i = 0; i < count; i++) {
        const spec = ORNAMENTS[i];
        const effectiveLength = spec.stringLength + spec.size * 0.65;
        const naturalFreq = Math.sqrt(GRAVITY / effectiveLength);
        const localWind =
          (sharedBreeze + Math.sin(elapsed * (naturalFreq * 0.52) + spec.phase) * 0.055) *
          spec.windScale;

        // Damped gravity pendulum ODE: d2θ/dt2 = -(g / L) * sin(θ - θ0) + windTorque
        const restoring = -(GRAVITY / effectiveLength) * Math.sin(angles[i] - spec.baseAngle);
        const accel = restoring + localWind * 14.5;

        velocities[i] += accel * dt;
        velocities[i] *= Math.exp(-(spec.damping * 0.68) * dt);
        angles[i] += velocities[i] * dt;

        if (angles[i] > MAX_ANGLE) {
          angles[i] = MAX_ANGLE;
          velocities[i] *= -0.35;
        } else if (angles[i] < -MAX_ANGLE) {
          angles[i] = -MAX_ANGLE;
          velocities[i] *= -0.35;
        }

        const el = ornamentRefs.current[i];
        if (el) {
          el.style.transform = `rotate(${angles[i].toFixed(4)}rad)`;
        }
      }
    };

    const syncLoop = () => {
      if (visible && !document.hidden && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(step);
      } else if ((!visible || document.hidden) && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              visible = Boolean(entry?.isIntersecting);
              syncLoop();
            },
            { threshold: 0.01 },
          )
        : null;

    if (observer) observer.observe(bar);
    document.addEventListener('visibilitychange', syncLoop);
    syncLoop();

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', syncLoop);
      bar.removeEventListener('pointerenter', refreshRect);
      bar.removeEventListener('pointermove', onPointerMove);
      bar.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', refreshRect);
    };
  }, []);

  return (
    <div
      ref={barRef}
      className={styles.bar}
      role="region"
      aria-label="Seasonal greeting"
      data-festive-announcement=""
    >
      {/* Subtle floating warm-white decorative lights near upper edge */}
      <div className={styles.lights} aria-hidden="true">
        {FAIRY_LIGHTS.map((light, index) => (
          <span
            key={index}
            className={styles.light}
            style={
              {
                '--light-x': light.x,
                '--light-y': light.y,
                '--light-size': light.size,
                '--light-dur': light.dur,
                '--light-delay': light.delay,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Physics-driven hanging Christmas ornaments */}
      <div className={styles.ornamentLayer} aria-hidden="true">
        {ORNAMENTS.map((spec, index) => (
          <div
            key={spec.id}
            ref={(el) => {
              ornamentRefs.current[index] = el;
            }}
            className={cn(styles.ornamentPivot, TIER_CLASS[spec.tier])}
            style={{ '--orn-x': getOrnamentLeft(spec) } as CSSProperties}
          >
            <OrnamentArtwork spec={spec} />
          </div>
        ))}
      </div>

      {/* Centered Champagne-Gold Message */}
      <div className={styles.messageWrap}>
        <svg className={styles.star} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path
            d="M6 0.5L7.1 4.9L11.5 6L7.1 7.1L6 11.5L4.9 7.1L0.5 6L4.9 4.9Z"
            fill="currentColor"
          />
        </svg>
        <p className={styles.message}>{displayMessage}</p>
        <svg className={styles.star} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path
            d="M6 0.5L7.1 4.9L11.5 6L7.1 7.1L6 11.5L4.9 7.1L0.5 6L4.9 4.9Z"
            fill="currentColor"
          />
        </svg>
      </div>
    </div>
  );
}
