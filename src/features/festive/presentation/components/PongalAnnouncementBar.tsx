'use client';

import { useEffect, useRef } from 'react';
import styles from './PongalAnnouncementBar.module.css';

interface SwingElement {
  pivotX: number;
  pivotY: number;
  maxRad: number;
  freq: number;
  phase: number;
  damping: number;
  windScale: number;
  xRatio: number;
}

// 13 animated SVG elements per side: 5 mango leaves, 3 marigolds, 5 sugarcane leaves.
const SIDE_SWING_SPECS: readonly Omit<SwingElement, 'xRatio'>[] = [
  // Mango leaves along the curved thoranam (max ±3 deg ≈ 0.052 rad)
  { pivotX: 25, pivotY: 13, maxRad: 0.052, freq: 2.3, phase: 0.2, damping: 0.52, windScale: 0.92 },
  { pivotX: 52, pivotY: 20, maxRad: 0.052, freq: 2.05, phase: 1.1, damping: 0.48, windScale: 1.04 },
  { pivotX: 79, pivotY: 22, maxRad: 0.052, freq: 2.2, phase: 2.0, damping: 0.5, windScale: 0.96 },
  { pivotX: 106, pivotY: 19, maxRad: 0.052, freq: 2.1, phase: 2.9, damping: 0.49, windScale: 1.02 },
  { pivotX: 131, pivotY: 12, maxRad: 0.052, freq: 2.35, phase: 3.8, damping: 0.53, windScale: 0.9 },
  // Marigold flowers (independent soft spring swing, max ±4.2 deg ≈ 0.073 rad)
  {
    pivotX: 37,
    pivotY: 17,
    maxRad: 0.073,
    freq: 2.55,
    phase: 0.65,
    damping: 0.44,
    windScale: 1.15,
  },
  { pivotX: 92, pivotY: 21, maxRad: 0.073, freq: 2.4, phase: 1.85, damping: 0.42, windScale: 1.2 },
  { pivotX: 142, pivotY: 7, maxRad: 0.073, freq: 2.6, phase: 3.15, damping: 0.45, windScale: 1.1 },
  // Sugarcane leaves sprouting from stationary stalks (gentle ±2.6 deg ≈ 0.045 rad breeze)
  { pivotX: 213, pivotY: 21, maxRad: 0.045, freq: 1.7, phase: 0.4, damping: 0.56, windScale: 0.85 },
  {
    pivotX: 215,
    pivotY: 17,
    maxRad: 0.045,
    freq: 1.85,
    phase: 1.5,
    damping: 0.54,
    windScale: 0.92,
  },
  {
    pivotX: 223,
    pivotY: 19,
    maxRad: 0.045,
    freq: 1.65,
    phase: 2.4,
    damping: 0.55,
    windScale: 0.88,
  },
  { pivotX: 227, pivotY: 16, maxRad: 0.045, freq: 1.9, phase: 3.3, damping: 0.52, windScale: 0.95 },
  {
    pivotX: 228,
    pivotY: 22,
    maxRad: 0.045,
    freq: 1.75,
    phase: 4.1,
    damping: 0.55,
    windScale: 0.86,
  },
];

const ALL_SWING_SPECS: readonly SwingElement[] = [
  ...SIDE_SWING_SPECS.map((s) => ({ ...s, xRatio: (s.pivotX / 252) * 0.16 })),
  ...SIDE_SWING_SPECS.map((s) => ({
    ...s,
    phase: s.phase + 1.45,
    xRatio: 1 - (s.pivotX / 252) * 0.16,
  })),
];

function GoldenSunIcon() {
  const rays = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg className={styles.sun} viewBox="0 0 32 32" aria-hidden="true">
      <g className={styles.sunRays}>
        {rays.map((deg, idx) => {
          const longRay = idx % 2 === 0;
          const inner = 8.4;
          const outer = longRay ? 14.8 : 12.6;
          return (
            <line
              key={deg}
              x1="16"
              y1={16 - inner}
              x2="16"
              y2={16 - outer}
              stroke="#FFD978"
              strokeWidth={longRay ? '1.35' : '1.05'}
              strokeLinecap="round"
              transform={`rotate(${deg} 16 16)`}
            />
          );
        })}
      </g>
      <circle cx="16" cy="16" r="6.4" fill="#F8E7AC" />
      <circle cx="16" cy="16" r="4.3" fill="#FFD978" />
      <circle cx="14.5" cy="14.5" r="1.4" fill="#FFF8DC" opacity="0.7" />
    </svg>
  );
}

function MarigoldBloom({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="7.2" fill="#FF8C00" />
      <circle cx={cx - 2.4} cy={cy - 2.2} r="3.4" fill="#FFB800" />
      <circle cx={cx + 2.4} cy={cy - 2.2} r="3.4" fill="#FFB800" />
      <circle cx={cx - 2.8} cy={cy + 2} r="3.3" fill="#FFA600" />
      <circle cx={cx + 2.8} cy={cy + 2} r="3.3" fill="#FFA600" />
      <circle cx={cx} cy={cy - 3.1} r="3.2" fill="#FFCA28" />
      <circle cx={cx} cy={cy + 3} r="3.1" fill="#FFA000" />
      <circle cx={cx} cy={cy} r="3.6" fill="#FFD54F" />
      <circle cx={cx} cy={cy} r="1.6" fill="#FF8C00" opacity="0.8" />
    </g>
  );
}

function MangoLeaf({ x, y, tilt = 0 }: { x: number; y: number; tilt?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <path
        d="M 0 0 C -5.2 6.5 -5.4 16.5 0 24.5 C 5.4 16.5 5.2 6.5 0 0 Z"
        fill="#669B28"
        stroke="#487518"
        strokeWidth="0.7"
      />
      <path d="M 0 1.2 L 0 22.8" stroke="#98C94B" strokeWidth="0.85" strokeLinecap="round" />
      <path
        d="M 0 7 L -2.6 10 M 0 11 L 2.6 14 M 0 15 L -2.2 17.5"
        stroke="#8BBF3F"
        strokeWidth="0.55"
        strokeLinecap="round"
        opacity="0.75"
      />
    </g>
  );
}

interface PongalClusterSvgProps {
  side: 'left' | 'right';
  registerRef: (slotIndex: number, el: SVGGElement | null) => void;
}

function PongalClusterSvg({ side, registerRef }: PongalClusterSvgProps) {
  const baseIndex = side === 'left' ? 0 : SIDE_SWING_SPECS.length;
  const setSlot = (localIdx: number) => (el: SVGGElement | null) => {
    registerRef(baseIndex + localIdx, el);
  };

  return (
    <svg
      className={side === 'right' ? `${styles.decorSvg} ${styles.decorSvgRight}` : styles.decorSvg}
      viewBox="0 0 252 67"
      preserveAspectRatio="xMinYMid meet"
      aria-hidden="true"
    >
      {/* 1. Hanging Mango Leaf Thoranam & Marigold Garland */}
      <g className={styles.thoranamOnly}>
        {/* Thin curved golden hanging string */}
        <path
          d="M 6 0 Q 78 26 152 0"
          fill="none"
          stroke="#E8C46A"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Mango leaves (slots 0..4) */}
        <g ref={setSlot(0)}>
          <MangoLeaf x={25} y={13} tilt={8} />
        </g>
        <g ref={setSlot(1)}>
          <MangoLeaf x={52} y={20} tilt={3} />
        </g>
        <g ref={setSlot(2)}>
          <MangoLeaf x={79} y={22} tilt={0} />
        </g>
        <g ref={setSlot(3)}>
          <MangoLeaf x={106} y={19} tilt={-3} />
        </g>
        <g ref={setSlot(4)}>
          <MangoLeaf x={131} y={12} tilt={-8} />
        </g>

        {/* Golden marigold flowers (slots 5..7) */}
        <g ref={setSlot(5)}>
          <MarigoldBloom cx={37} cy={22} />
        </g>
        <g ref={setSlot(6)}>
          <MarigoldBloom cx={92} cy={27} />
        </g>
        <g ref={setSlot(7)}>
          <MarigoldBloom cx={142} cy={14} />
        </g>
      </g>

      {/* 2. Fresh Green Sugarcane Stalks (stationary) & Swaying Leaves (slots 8..12) */}
      <g className={styles.sugarcaneGroup}>
        {/* Left stalk */}
        <g transform="rotate(-9 210 66)">
          <rect x="207" y="18" width="5.2" height="50" rx="1.6" fill="#8DBE3F" />
          <rect x="207" y="18" width="1.8" height="50" rx="1" fill="#A8D659" opacity="0.65" />
          <line x1="206.6" y1="30" x2="212.6" y2="30" stroke="#DCEB9B" strokeWidth="1.3" />
          <line x1="206.6" y1="43" x2="212.6" y2="43" stroke="#DCEB9B" strokeWidth="1.3" />
          <line x1="206.6" y1="56" x2="212.6" y2="56" stroke="#DCEB9B" strokeWidth="1.3" />
        </g>
        {/* Right stalk */}
        <g transform="rotate(11 224 66)">
          <rect x="220" y="16" width="5.2" height="52" rx="1.6" fill="#7AAE31" />
          <rect x="220" y="16" width="1.8" height="52" rx="1" fill="#9ED14C" opacity="0.6" />
          <line x1="219.6" y1="28" x2="225.6" y2="28" stroke="#DCEB9B" strokeWidth="1.3" />
          <line x1="219.6" y1="41" x2="225.6" y2="41" stroke="#DCEB9B" strokeWidth="1.3" />
          <line x1="219.6" y1="54" x2="225.6" y2="54" stroke="#DCEB9B" strokeWidth="1.3" />
        </g>

        {/* Independent swaying sugarcane leaves */}
        <g ref={setSlot(8)}>
          <path d="M 213 21 Q 198 10 190 22 Q 202 17 213 23 Z" fill="#669B28" />
        </g>
        <g ref={setSlot(9)}>
          <path d="M 215 17 Q 206 2 199 7 Q 209 10 216 19 Z" fill="#7CB134" />
        </g>
        <g ref={setSlot(10)}>
          <path d="M 223 19 Q 221 2 227 1 Q 227 10 225 20 Z" fill="#8DBE3F" />
        </g>
        <g ref={setSlot(11)}>
          <path d="M 227 16 Q 241 4 249 14 Q 237 13 227 19 Z" fill="#73A82B" />
        </g>
        <g ref={setSlot(12)}>
          <path d="M 228 22 Q 244 16 250 28 Q 239 24 227 25 Z" fill="#5D8F22" />
        </g>
      </g>

      {/* 3. Stationary Traditional Decorated Pongal Clay Pot + Overflowing Rice + Steam */}
      <g>
        {/* Delicate animated steam curls */}
        <path
          className={styles.steam1}
          d="M 176 24 Q 173 18 176 12"
          fill="none"
          stroke="#FFF5DC"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          className={styles.steam2}
          d="M 184 22 Q 187 15 184 8"
          fill="none"
          stroke="#FFF5DC"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          className={styles.steam3}
          d="M 192 24 Q 195 18 192 12"
          fill="none"
          stroke="#FFF5DC"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Overflowing white Pongal rice mound */}
        <g className={styles.riceFoam}>
          <path
            d="M 167 35 C 166 28 173 24 184 24 C 195 24 202 28 201 35 C 203 38 201 42 198 41 C 197 38 194 37 191 39 C 188 36 180 36 177 39 C 174 37 170 38 169 41 C 166 42 165 38 167 35 Z"
            fill="#FFF5DC"
          />
          <circle cx="177" cy="29" r="2.2" fill="#FFFFFF" opacity="0.85" />
          <circle cx="185" cy="27.5" r="2.5" fill="#FFFFFF" opacity="0.9" />
          <circle cx="192" cy="30" r="2" fill="#FFFFFF" opacity="0.8" />
        </g>

        {/* Clay pot rim */}
        <ellipse cx="184" cy="36.5" rx="15.5" ry="3.2" fill="#D26934" />
        {/* Clay pot belly */}
        <path
          d="M 170 38 C 162 46 163 60 173 66 L 195 66 C 205 60 206 46 198 38 Z"
          fill="#BC5427"
        />
        {/* Subtle warm ceramic highlight */}
        <path
          d="M 173 41 C 168 48 168 57 174 63"
          fill="none"
          stroke="#E07C48"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.55"
        />
        {/* Traditional golden ornamental band & kolams on the clay pot */}
        <path
          d="M 168 45 Q 184 49 200 45"
          fill="none"
          stroke="#FFD978"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M 167 51 L 172 48 L 176 52 L 180 48.5 L 184 52.5 L 188 48.5 L 192 52 L 196 48 L 201 51"
          fill="none"
          stroke="#F8E7AC"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 168 56.5 Q 184 60 200 56.5"
          fill="none"
          stroke="#FFD978"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <circle cx="175" cy="54.2" r="1.1" fill="#FFD978" />
        <circle cx="184" cy="55.2" r="1.2" fill="#FFD978" />
        <circle cx="193" cy="54.2" r="1.1" fill="#FFD978" />
      </g>
    </svg>
  );
}

export const DEFAULT_PONGAL_BANNER_TEXT = 'HAPPY THAI PONGAL';

export function PongalAnnouncementBar({ message }: { message?: string }) {
  const displayText = message?.trim() || DEFAULT_PONGAL_BANNER_TEXT;
  const barRef = useRef<HTMLDivElement>(null);
  const swingRefs = useRef<Array<SVGGElement | null>>([]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const count = ALL_SWING_SPECS.length;
    const angles = new Float32Array(count);
    const velocities = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      angles[i] = (i % 2 === 0 ? 1 : -1) * ALL_SWING_SPECS[i].maxRad * 0.35;
      velocities[i] = (i % 2 === 0 ? 1 : -1) * 0.05;
    }

    let lastPointerX: number | null = null;
    let lastPointerTime = 0;
    let barRect = bar.getBoundingClientRect();

    const refreshRect = () => {
      barRect = bar.getBoundingClientRect();
    };

    const onPointerMove = (event: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(8, now - lastPointerTime);
      const vx = lastPointerX === null ? 0 : (event.clientX - lastPointerX) / dt;
      lastPointerX = event.clientX;
      lastPointerTime = now;
      if (Math.abs(vx) < 0.02 || barRect.width <= 0) return;

      const relX = event.clientX - barRect.left;
      const clampedVx = Math.max(-1.4, Math.min(1.4, vx));
      const scale = event.pointerType === 'touch' ? 0.14 : 0.22;

      for (let i = 0; i < count; i++) {
        const elemX = ALL_SWING_SPECS[i].xRatio * barRect.width;
        const dist = Math.abs(relX - elemX);
        if (dist < 110) {
          const proximity = 1 - dist / 110;
          velocities[i] += -clampedVx * proximity * proximity * scale;
        }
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

    const step = (now: number) => {
      if (!visible || document.hidden) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(step);
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const sharedBreeze =
        Math.sin(elapsed * 0.78) * 0.045 +
        Math.sin(elapsed * 1.48 + 0.7) * 0.02 +
        Math.pow(Math.max(0, Math.sin(elapsed * 0.31)), 3) * 0.035;

      for (let i = 0; i < count; i++) {
        const spec = ALL_SWING_SPECS[i];
        const wind =
          (sharedBreeze + Math.sin(elapsed * (spec.freq * 0.55) + spec.phase) * 0.028) *
          spec.windScale;
        const restoring = -(spec.freq * spec.freq) * Math.sin(angles[i]);
        const accel = restoring + wind * 3.8;

        velocities[i] += accel * dt;
        velocities[i] *= Math.exp(-spec.damping * dt);
        angles[i] += velocities[i] * dt;

        if (angles[i] > spec.maxRad) {
          angles[i] = spec.maxRad;
          velocities[i] *= -0.35;
        } else if (angles[i] < -spec.maxRad) {
          angles[i] = -spec.maxRad;
          velocities[i] *= -0.35;
        }

        const el = swingRefs.current[i];
        if (el) {
          const deg = (angles[i] * 180) / Math.PI;
          el.setAttribute('transform', `rotate(${deg.toFixed(2)} ${spec.pivotX} ${spec.pivotY})`);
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

  const registerRef = (slotIndex: number, el: SVGGElement | null) => {
    swingRefs.current[slotIndex] = el;
  };

  return (
    <div
      ref={barRef}
      className={styles.bar}
      role="region"
      aria-label="Thai Pongal seasonal greeting"
      data-festive-announcement="pongal"
    >
      {/* Left Pongal Decoration Group */}
      <div className={`${styles.decorGroup} ${styles.decorLeft}`} aria-hidden="true">
        <PongalClusterSvg side="left" registerRef={registerRef} />
      </div>

      {/* Centered Champagne-Gold Message + Traditional Golden Sun Symbols */}
      <div className={styles.messageWrap}>
        <GoldenSunIcon />
        <p className={styles.message}>{displayText}</p>
        <GoldenSunIcon />
      </div>

      {/* Right Mirrored Pongal Decoration Group */}
      <div className={`${styles.decorGroup} ${styles.decorRight}`} aria-hidden="true">
        <PongalClusterSvg side="right" registerRef={registerRef} />
      </div>
    </div>
  );
}
