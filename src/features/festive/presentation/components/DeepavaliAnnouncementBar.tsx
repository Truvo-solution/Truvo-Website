'use client';

import { useEffect, useRef } from 'react';
import styles from './DeepavaliAnnouncementBar.module.css';

interface LampSpec {
  id: string;
  cx: number;
  baseY: number;
  scale: number;
  phase: number;
  freq: number;
  className?: string;
}

// 3 Agal Vilakku lamps per side: small outer, 1.5x central primary, small inner.
const SIDE_LAMPS: readonly LampSpec[] = [
  {
    id: 'outer',
    cx: 58,
    baseY: 63,
    scale: 0.72,
    phase: 0.4,
    freq: 5.2,
    className: styles.outerLamp,
  },
  { id: 'center', cx: 112, baseY: 64, scale: 1.08, phase: 1.9, freq: 4.5 },
  {
    id: 'inner',
    cx: 168,
    baseY: 63,
    scale: 0.72,
    phase: 3.3,
    freq: 5.6,
    className: styles.innerLamp,
  },
];

interface FlameDomRefs {
  outer: SVGPathElement | null;
  mid: SVGPathElement | null;
  core: SVGPathElement | null;
  glow: SVGCircleElement | null;
  rimHighlight: SVGEllipseElement | null;
}

const TOTAL_LAMPS = SIDE_LAMPS.length * 2;

function buildFlamePath(
  wx: number,
  wy: number,
  width: number,
  height: number,
  swayX: number,
): string {
  const tipX = wx + swayX;
  const tipY = wy - height;
  const midY = wy - height * 0.42;
  const ctrlX = swayX * 0.45;
  return `M ${wx.toFixed(2)} ${wy.toFixed(2)} C ${(wx - width).toFixed(2)} ${(wy - height * 0.24).toFixed(2)}, ${(wx - width * 0.78 + ctrlX).toFixed(2)} ${midY.toFixed(2)}, ${tipX.toFixed(2)} ${tipY.toFixed(2)} C ${(wx + width * 0.78 + ctrlX).toFixed(2)} ${midY.toFixed(2)}, ${(wx + width).toFixed(2)} ${(wy - height * 0.24).toFixed(2)}, ${wx.toFixed(2)} ${wy.toFixed(2)} Z`;
}

function MiniFireworkSvg({ className }: { className: string }) {
  const spokes = Array.from({ length: 10 }, (_, i) => i * 36);
  return (
    <svg className={className} viewBox="0 0 36 36" aria-hidden="true">
      {spokes.map((deg, idx) => (
        <g key={deg} transform={`rotate(${deg} 18 18)`}>
          <line
            x1="18"
            y1="12"
            x2="18"
            y2={idx % 2 === 0 ? '4.5' : '7'}
            stroke={idx % 2 === 0 ? '#FFD43B' : '#FF9D3C'}
            strokeWidth="1.05"
            strokeLinecap="round"
          />
          <circle cx="18" cy={idx % 2 === 0 ? '3.5' : '6'} r="0.9" fill="#FFF4A3" />
        </g>
      ))}
      <circle cx="18" cy="18" r="1.8" fill="#FFFDE8" />
    </svg>
  );
}

function SparklingStar({ right = false }: { right?: boolean }) {
  return (
    <svg
      className={right ? `${styles.star} ${styles.starRight}` : styles.star}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {/* Elongated 4-point golden star */}
      <path
        d="M12 0.8 C12.4 8.2 15.8 11.6 23.2 12 C15.8 12.4 12.4 15.8 12 23.2 C11.6 15.8 8.2 12.4 0.8 12 C8.2 11.6 11.6 8.2 12 0.8 Z"
        fill="#F9D993"
      />
      {/* Diagonal micro-rays */}
      <path
        d="M12 6.8 L13.2 10.8 L17.2 12 L13.2 13.2 L12 17.2 L10.8 13.2 L6.8 12 L10.8 10.8 Z"
        fill="#FFE8AF"
        opacity="0.72"
      />
      <circle cx="12" cy="12" r="2.2" fill="#FFFDF2" />
    </svg>
  );
}

interface AgalVilakkuProps {
  spec: LampSpec;
  slotIndex: number;
  gradPrefix: string;
  registerFlame: (slotIndex: number, part: keyof FlameDomRefs, el: SVGElement | null) => void;
}

function AgalVilakku({ spec, slotIndex, gradPrefix, registerFlame }: AgalVilakkuProps) {
  const { cx, baseY, scale, className } = spec;
  const wx = 0;
  const wy = -19;

  return (
    <g className={className} transform={`translate(${cx} ${baseY}) scale(${scale})`}>
      {/* Ambient radial flame halo */}
      <circle
        ref={(el) => registerFlame(slotIndex, 'glow', el)}
        cx={wx}
        cy={wy - 11}
        r="24"
        fill={`url(#${gradPrefix}-glow)`}
        opacity="0.75"
      />

      {/* Multi-layered procedural flame anchored at wick (0, -19) */}
      <path
        ref={(el) => registerFlame(slotIndex, 'outer', el)}
        d={buildFlamePath(wx, wy, 6.2, 22, 0)}
        fill={`url(#${gradPrefix}-flame-outer)`}
      />
      <path
        ref={(el) => registerFlame(slotIndex, 'mid', el)}
        d={buildFlamePath(wx, wy - 0.5, 4.1, 15.5, 0)}
        fill="#FFD43B"
      />
      <path
        ref={(el) => registerFlame(slotIndex, 'core', el)}
        d={buildFlamePath(wx, wy - 1.2, 2.1, 8.8, 0)}
        fill="#FFFDE8"
      />

      {/* Small cotton wick */}
      <path
        d="M -1 -17.5 Q 0 -20 1 -17.5"
        fill="none"
        stroke="#4A1A06"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Stationary clay lamp underside shadow */}
      <ellipse cx="0" cy="-1.2" rx="14" ry="2.6" fill="#290020" opacity="0.6" />

      {/* Traditional terracotta bowl */}
      <path
        d="M -21 -14 C -19 -4 -10 0 0 0 C 10 0 19 -4 21 -14 Z"
        fill={`url(#${gradPrefix}-clay)`}
      />

      {/* Fine golden lotus-petal engravings along the bowl */}
      <path
        d="M -15 -11 Q -11 -5 -7 -11 Q -3.5 -4.5 0 -11 Q 3.5 -4.5 7 -11 Q 11 -5 15 -11"
        fill="none"
        stroke="#F2B14C"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.82"
      />
      <circle cx="-11" cy="-6.2" r="0.85" fill="#F5CB79" opacity="0.85" />
      <circle cx="0" cy="-5.2" r="0.95" fill="#FFE8AF" opacity="0.9" />
      <circle cx="11" cy="-6.2" r="0.85" fill="#F5CB79" opacity="0.85" />

      {/* Curved elliptical upper rim */}
      <ellipse
        cx="0"
        cy="-14"
        rx="21"
        ry="4.2"
        fill="#602309"
        stroke="#F2B14C"
        strokeWidth="1.25"
      />

      {/* Oil surface inside bowl */}
      <ellipse cx="0" cy="-14.2" rx="17" ry="2.6" fill="#3D1204" />

      {/* Flickering golden reflection on clay rim synced to flame brightness */}
      <ellipse
        ref={(el) => registerFlame(slotIndex, 'rimHighlight', el)}
        cx="0"
        cy="-14.4"
        rx="11"
        ry="1.7"
        fill="#FFD43B"
        opacity="0.52"
      />
    </g>
  );
}

interface DeepavaliClusterProps {
  side: 'left' | 'right';
  registerFlame: (slotIndex: number, part: keyof FlameDomRefs, el: SVGElement | null) => void;
}

function DeepavaliClusterSvg({ side, registerFlame }: DeepavaliClusterProps) {
  const gradPrefix = `diwali-${side}`;
  const slotOffset = side === 'left' ? 0 : SIDE_LAMPS.length;

  return (
    <svg
      className={side === 'right' ? `${styles.decorSvg} ${styles.decorSvgRight}` : styles.decorSvg}
      viewBox="0 0 260 67"
      preserveAspectRatio="xMinYMid meet"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${gradPrefix}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF4A3" stopOpacity="0.62" />
          <stop offset="42%" stopColor="#FF8700" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#FF8700" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${gradPrefix}-flame-outer`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFD43B" />
          <stop offset="55%" stopColor="#FF8700" />
          <stop offset="100%" stopColor="#D94E00" />
        </linearGradient>
        <linearGradient id={`${gradPrefix}-clay`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#B85B20" />
          <stop offset="55%" stopColor="#A94C19" />
          <stop offset="100%" stopColor="#602309" />
        </linearGradient>
        <linearGradient id={`${gradPrefix}-kolam-fade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E6AC4F" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#C78935" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Outer Tamil Sikku Kolam pattern (clearly visible gold) */}
      <g fill="none" stroke="#E6AC4F" strokeWidth="1.05" opacity="0.72">
        <path d="M 8 34 C 8 16 32 16 32 34 C 32 52 8 52 8 34 Z" />
        <path d="M 20 12 C 36 12 36 56 20 56 C 4 56 4 12 20 12 Z" />
        <path d="M 20 4 L 38 34 L 20 64 L 2 34 Z" stroke="#C78935" strokeWidth="0.85" />
        <path
          d="M 32 18 Q 52 8 72 22 Q 92 36 72 50 Q 52 62 32 48"
          stroke="#C78935"
          opacity="0.62"
        />
        <circle
          cx="20"
          cy="34"
          r="2.2"
          fill="#F5CB79"
          stroke="none"
          className={styles.kolamDotGlow}
        />
        <circle cx="20" cy="18" r="1.3" fill="#F5CB79" stroke="none" />
        <circle cx="20" cy="50" r="1.3" fill="#F5CB79" stroke="none" />
        <circle cx="10" cy="34" r="1.2" fill="#E6AC4F" stroke="none" />
        <circle cx="30" cy="34" r="1.2" fill="#E6AC4F" stroke="none" />
      </g>

      {/* Subtle inner Sikku Kolam pattern fading gently toward the open centre */}
      <g
        className={styles.innerKolam}
        fill="none"
        stroke={`url(#${gradPrefix}-kolam-fade)`}
        strokeWidth="0.95"
      >
        <path d="M 184 34 C 184 17 210 17 210 34 C 210 51 184 51 184 34 Z" />
        <path d="M 197 10 L 222 34 L 197 58 L 176 34 Z" />
        <path d="M 210 20 Q 232 12 252 28" />
        <path d="M 210 48 Q 232 56 252 40" />
        <circle cx="197" cy="34" r="1.7" fill="#F5CB79" stroke="none" opacity="0.55" />
        <circle cx="222" cy="34" r="1.2" fill="#E6AC4F" stroke="none" opacity="0.35" />
      </g>

      {/* Subtle tiny golden light motes near the lamps */}
      <circle cx="88" cy="14" r="1.2" fill="#FFE8AF" className={styles.sparkMote} />
      <circle cx="136" cy="11" r="1.1" fill="#F9D993" className={styles.sparkMoteAlt} />
      <circle cx="112" cy="7" r="0.9" fill="#FFF4A3" className={styles.sparkMote} />

      {/* Three traditional Agal Vilakku oil lamps */}
      {SIDE_LAMPS.map((lamp, idx) => (
        <AgalVilakku
          key={lamp.id}
          spec={lamp}
          slotIndex={slotOffset + idx}
          gradPrefix={gradPrefix}
          registerFlame={registerFlame}
        />
      ))}
    </svg>
  );
}

export const DEFAULT_DEEPAVALI_BANNER_TEXT = 'HAPPY DIWALI';

export function DeepavaliAnnouncementBar({ message }: { message?: string }) {
  const displayText = message?.trim() || DEFAULT_DEEPAVALI_BANNER_TEXT;
  const barRef = useRef<HTMLDivElement>(null);
  const flameRefs = useRef<FlameDomRefs[]>(
    Array.from({ length: TOTAL_LAMPS }, () => ({
      outer: null,
      mid: null,
      core: null,
      glow: null,
      rimHighlight: null,
    })),
  );

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const specs = [
      ...SIDE_LAMPS,
      ...SIDE_LAMPS.map((s) => ({ ...s, phase: s.phase + 2.15, freq: s.freq * 1.06 })),
    ];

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

      // Occasional gentle shared breeze leaning nearby flames slightly together
      const sharedWind =
        Math.pow(Math.max(0, Math.sin(elapsed * 0.42)), 3) * 1.45 + Math.sin(elapsed * 1.15) * 0.45;

      for (let i = 0; i < TOTAL_LAMPS; i++) {
        const refs = flameRefs.current[i];
        if (!refs?.outer || !refs.mid || !refs.core) continue;

        const spec = specs[i];
        const t = elapsed * spec.freq + spec.phase;

        // Smooth multi-harmonic procedural noise for organic flame tip bending & height flicker
        const noiseX =
          Math.sin(t) * 0.85 + Math.sin(t * 1.73 + 1.1) * 0.52 + Math.sin(t * 2.89 + 2.4) * 0.28;
        const noiseH = Math.sin(t * 1.37 + 0.6) * 0.042 + Math.sin(t * 2.41 + 1.8) * 0.026;

        const swayX = sharedWind * (0.7 + (i % 3) * 0.15) + noiseX;
        const heightFactor = 1 + noiseH;
        const brightness = 0.72 + noiseH * 2.4 + Math.sin(t * 1.9) * 0.08;

        refs.outer.setAttribute('d', buildFlamePath(0, -19, 6.2, 22 * heightFactor, swayX));
        refs.mid.setAttribute(
          'd',
          buildFlamePath(0, -19.5, 4.1, 15.5 * heightFactor, swayX * 0.78),
        );
        refs.core.setAttribute(
          'd',
          buildFlamePath(0, -20.2, 2.1, 8.8 * heightFactor, swayX * 0.45),
        );

        if (refs.glow) {
          refs.glow.setAttribute('r', (23.5 + noiseH * 42).toFixed(2));
          refs.glow.setAttribute('opacity', Math.max(0.55, Math.min(0.95, brightness)).toFixed(3));
        }
        if (refs.rimHighlight) {
          refs.rimHighlight.setAttribute(
            'opacity',
            Math.max(0.36, Math.min(0.75, brightness * 0.74)).toFixed(3),
          );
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
    };
  }, []);

  const registerFlame = (slotIndex: number, part: keyof FlameDomRefs, el: SVGElement | null) => {
    const slot = flameRefs.current[slotIndex];
    if (!slot) return;
    if (part === 'glow') slot.glow = el as SVGCircleElement | null;
    else if (part === 'rimHighlight') slot.rimHighlight = el as SVGEllipseElement | null;
    else slot[part] = el as SVGPathElement | null;
  };

  return (
    <div
      ref={barRef}
      className={styles.bar}
      role="region"
      aria-label="Deepavali seasonal greeting"
      data-festive-announcement="deepavali"
    >
      {/* Subtle miniature golden firework blooms in the side breathing space */}
      <div className={styles.fireworkLayer} aria-hidden="true">
        <MiniFireworkSvg className={`${styles.fireworkBurst} ${styles.fireworkLeft}`} />
        <MiniFireworkSvg className={`${styles.fireworkBurst} ${styles.fireworkRight}`} />
      </div>

      {/* Left Agal Vilakku Lamps & Tamil Kolam */}
      <div className={`${styles.decorGroup} ${styles.decorLeft}`} aria-hidden="true">
        <DeepavaliClusterSvg side="left" registerFlame={registerFlame} />
      </div>

      {/* Centered Champagne-Gold Greeting + Golden Sparkling Stars */}
      <div className={styles.messageWrap}>
        <SparklingStar />
        <p className={styles.message}>{displayText}</p>
        <SparklingStar right />
      </div>

      {/* Right Mirrored Agal Vilakku Lamps & Tamil Kolam */}
      <div className={`${styles.decorGroup} ${styles.decorRight}`} aria-hidden="true">
        <DeepavaliClusterSvg side="right" registerFlame={registerFlame} />
      </div>
    </div>
  );
}
