'use client';

import { useEffect, useRef } from 'react';
import { VesakLantern, type VesakLanternTone } from './VesakLantern';
import styles from './VesakAnnouncementBar.module.css';

interface BarLanternConfig {
  id: string;
  side: 'left' | 'right';
  tone: VesakLanternTone;
  lower?: boolean;
  hideMobile?: boolean;
  hideCompact?: boolean;
  stringLength: number;
  /** Natural pendulum frequency in rad/s. */
  omega: number;
  /** Velocity damping factor. */
  damping: number;
  /** Wind response multiplier. */
  windGain: number;
  /** Initial phase offset. */
  phase: number;
}

const BAR_LANTERNS: readonly BarLanternConfig[] = [
  {
    id: 'vb-l1',
    side: 'left',
    tone: 'white',
    stringLength: 6,
    omega: 2.15,
    damping: 0.65,
    windGain: 1.0,
    phase: 0.2,
  },
  {
    id: 'vb-l2',
    side: 'left',
    tone: 'orange',
    lower: true,
    hideCompact: true,
    stringLength: 14,
    omega: 1.85,
    damping: 0.58,
    windGain: 1.18,
    phase: 1.4,
  },
  {
    id: 'vb-l3',
    side: 'left',
    tone: 'pink',
    hideMobile: true,
    stringLength: 8,
    omega: 2.32,
    damping: 0.68,
    windGain: 0.94,
    phase: 2.5,
  },
  {
    id: 'vb-r1',
    side: 'right',
    tone: 'pink',
    hideMobile: true,
    stringLength: 8,
    omega: 2.26,
    damping: 0.66,
    windGain: 0.96,
    phase: 3.1,
  },
  {
    id: 'vb-r2',
    side: 'right',
    tone: 'orange',
    lower: true,
    hideCompact: true,
    stringLength: 14,
    omega: 1.9,
    damping: 0.6,
    windGain: 1.15,
    phase: 4.3,
  },
  {
    id: 'vb-r3',
    side: 'right',
    tone: 'white',
    stringLength: 6,
    omega: 2.1,
    damping: 0.64,
    windGain: 1.04,
    phase: 5.2,
  },
];

interface GoldParticleSpec {
  left: string;
  top: string;
  size: number;
  variant: 'base' | 'alt' | 'slow';
}

const GOLD_PARTICLES: readonly GoldParticleSpec[] = [
  { left: '15.5%', top: '26%', size: 2.5, variant: 'base' },
  { left: '17.8%', top: '64%', size: 2, variant: 'alt' },
  { left: '20.2%', top: '34%', size: 3, variant: 'slow' },
  { left: '22.4%', top: '70%', size: 2, variant: 'base' },
  { left: '24.8%', top: '42%', size: 2.5, variant: 'alt' },
  { left: '75.2%', top: '44%', size: 2.5, variant: 'alt' },
  { left: '77.6%', top: '68%', size: 2, variant: 'slow' },
  { left: '79.8%', top: '30%', size: 3, variant: 'base' },
  { left: '82.2%', top: '62%', size: 2, variant: 'alt' },
  { left: '84.5%', top: '28%', size: 2.5, variant: 'slow' },
];

function GoldenLotusOutline({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 36 24" fill="none" aria-hidden="true">
      {/* Center upright petal */}
      <path
        d="M18 3C15.8 7.5 14.8 12.2 18 18.8C21.2 12.2 20.2 7.5 18 3Z"
        stroke="#F8E4A0"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Inner side petals */}
      <path
        d="M18 18.8C13.6 15.2 11.4 10.6 11.6 6.2C14.8 8.3 16.8 12.4 18 18.8Z"
        stroke="#F8E4A0"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <path
        d="M18 18.8C22.4 15.2 24.6 10.6 24.4 6.2C21.2 8.3 19.2 12.4 18 18.8Z"
        stroke="#F8E4A0"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      {/* Outer wide petals */}
      <path
        d="M17.2 19.2C11.4 18.4 6.6 15.2 4.8 10.8C9.2 11.1 13.4 14 17.2 19.2Z"
        stroke="#FFEAB0"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M18.8 19.2C24.6 18.4 29.4 15.2 31.2 10.8C26.8 11.1 22.6 14 18.8 19.2Z"
        stroke="#FFEAB0"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      {/* Delicate golden base arc */}
      <path
        d="M9.5 20.4C14.2 21.8 21.8 21.8 26.5 20.4"
        stroke="#F8E4A0"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.82"
      />
    </svg>
  );
}

/**
 * Full-width Sri Lankan Vesak announcement bar positioned immediately above the navbar.
 * Deep midnight-blue alternating stripes, champagne-gold HAPPY VESAK greeting flanked by
 * golden outlined lotus flowers, and 6 physics-driven Atapattam Vesak lanterns.
 */
export const DEFAULT_VESAK_BANNER_TEXT = 'HAPPY VESAK';

export function VesakAnnouncementBar({ message }: { message?: string }) {
  const displayText = message?.trim() || DEFAULT_VESAK_BANNER_TEXT;
  const barRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const bodyRefs = useRef<Array<SVGGElement | null>>([]);
  const fringeRefs = useRef<Array<SVGGElement | null>>([]);
  const glowRefs = useRef<Array<SVGCircleElement | null>>([]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const count = BAR_LANTERNS.length;
    const angle = new Float32Array(count);
    const vel = new Float32Array(count);
    const fringeAngle = new Float32Array(count);
    const fringeVel = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      angle[i] = Math.sin(BAR_LANTERNS[i]!.phase) * 2.2;
    }

    let lastPtrX: number | null = null;
    let lastPtrTime = 0;

    const onPointerMove = (event: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(8, now - lastPtrTime);
      const rawVx = lastPtrX === null ? 0 : (event.clientX - lastPtrX) / dt;
      lastPtrX = event.clientX;
      lastPtrTime = now;

      const clampedVx = Math.max(-2.0, Math.min(2.0, rawVx));
      const scale = event.pointerType === 'touch' ? 9 : 14;

      for (let i = 0; i < count; i += 1) {
        const slot = slotRefs.current[i];
        if (!slot) continue;
        const rect = slot.getBoundingClientRect();
        if (rect.width === 0) continue;
        const dx = event.clientX - (rect.left + rect.width * 0.5);
        const dist = Math.abs(dx);
        if (dist < 110) {
          const proximity = 1 - dist / 110;
          vel[i] += clampedVx * scale * proximity * proximity;
        }
      }
    };

    const onPointerLeave = () => {
      lastPtrX = null;
    };

    bar.addEventListener('pointermove', onPointerMove, { passive: true });
    bar.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const step = (now: number) => {
      frameId = requestAnimationFrame(step);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      // Gentle environmental evening breeze
      const breeze =
        Math.sin(elapsed * 0.55) * 1.45 +
        Math.sin(elapsed * 1.18 + 1.1) * 0.65 +
        Math.sin(elapsed * 0.24) * 0.85;

      for (let i = 0; i < count; i += 1) {
        const cfg = BAR_LANTERNS[i]!;
        const localWind = (breeze + Math.sin(elapsed * 0.9 + cfg.phase) * 0.9) * cfg.windGain;

        // Damped harmonic pendulum (gravity restoring force + air drag + wind)
        const restoring = -cfg.omega * cfg.omega * angle[i]!;
        const drag = -cfg.damping * vel[i]!;
        vel[i] += (restoring + drag + localWind * 2.1) * dt;
        angle[i] += vel[i]! * dt;

        // Clamp to graceful ±6° maximum swing
        if (angle[i]! > 6) {
          angle[i] = 6;
          vel[i] *= -0.35;
        } else if (angle[i]! < -6) {
          angle[i] = -6;
          vel[i] *= -0.35;
        }

        // Paper fringes follow body inertia with a lighter, slightly lagging spring
        const targetFringe = -angle[i]! * 0.55 + Math.sin(elapsed * 2.3 + cfg.phase) * 1.6;
        const fAccel = 18 * (targetFringe - fringeAngle[i]!) - 3.6 * fringeVel[i]!;
        fringeVel[i] += fAccel * dt;
        fringeAngle[i] += fringeVel[i]! * dt;

        const body = bodyRefs.current[i];
        if (body) {
          body.style.transform = `rotate(${angle[i]!.toFixed(2)}deg)`;
        }
        const fringe = fringeRefs.current[i];
        if (fringe) {
          fringe.style.transform = `rotate(${fringeAngle[i]!.toFixed(2)}deg)`;
        }
        const glow = glowRefs.current[i];
        if (glow) {
          const pulse = 0.82 + 0.18 * Math.sin(elapsed * 1.9 + cfg.phase * 1.7);
          glow.style.opacity = pulse.toFixed(3);
        }
      }
    };

    frameId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frameId);
      bar.removeEventListener('pointermove', onPointerMove);
      bar.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const leftLanterns = BAR_LANTERNS.map((cfg, idx) => ({ cfg, idx })).filter(
    (entry) => entry.cfg.side === 'left',
  );
  const rightLanterns = BAR_LANTERNS.map((cfg, idx) => ({ cfg, idx })).filter(
    (entry) => entry.cfg.side === 'right',
  );

  const renderSlot = (cfg: BarLanternConfig, idx: number) => (
    <div
      key={cfg.id}
      ref={(el) => {
        slotRefs.current[idx] = el;
      }}
      className={[
        styles.lanternSlot,
        cfg.lower ? styles.lanternSlotLower : '',
        cfg.hideMobile ? styles.lanternHideMobile : '',
        cfg.hideCompact ? styles.lanternHideCompact : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <VesakLantern
        idPrefix={cfg.id}
        tone={cfg.tone}
        stringLength={cfg.stringLength}
        className={styles.lanternSvg}
        bodyRef={(el) => {
          bodyRefs.current[idx] = el;
        }}
        fringeRef={(el) => {
          fringeRefs.current[idx] = el;
        }}
        glowRef={(el) => {
          glowRefs.current[idx] = el;
        }}
      />
    </div>
  );

  return (
    <div
      ref={barRef}
      className={styles.bar}
      role="region"
      aria-label="Vesak seasonal greeting"
      data-festive-announcement="vesak"
    >
      {/* Left 3 Atapattam Vesak lanterns (3%–12%) */}
      <div className={`${styles.lanternGroup} ${styles.lanternGroupLeft}`} aria-hidden="true">
        {leftLanterns.map(({ cfg, idx }) => renderSlot(cfg, idx))}
      </div>

      {/* Glowing golden light particles extending inward (15%–25% & 75%–85%) */}
      <div className={styles.particleField} aria-hidden="true">
        {GOLD_PARTICLES.map((dot, idx) => (
          <span
            key={idx}
            className={[
              styles.goldDot,
              dot.variant === 'alt' ? styles.goldDotAlt : '',
              dot.variant === 'slow' ? styles.goldDotSlow : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={{
              left: dot.left,
              top: dot.top,
              width: `${dot.size}px`,
              height: `${dot.size}px`,
            }}
          />
        ))}
      </div>

      {/* Central greeting flanked by golden outlined lotus flowers */}
      <div className={styles.messageWrap}>
        <GoldenLotusOutline className={styles.lotusIcon} />
        <p className={styles.message}>{displayText}</p>
        <GoldenLotusOutline className={`${styles.lotusIcon} ${styles.lotusIconRight}`} />
      </div>

      {/* Right 3 Atapattam Vesak lanterns (88%–97%) */}
      <div className={`${styles.lanternGroup} ${styles.lanternGroupRight}`} aria-hidden="true">
        {rightLanterns.map(({ cfg, idx }) => renderSlot(cfg, idx))}
      </div>
    </div>
  );
}
