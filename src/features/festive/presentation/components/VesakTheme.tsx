'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { VesakLantern, type VesakLanternTone } from './VesakLantern';
import styles from './VesakTheme.module.css';

interface HangingLanternSpec {
  id: string;
  tone: VesakLanternTone;
  stringLength: number;
  className: string;
  omega: number;
  damping: number;
  windGain: number;
  phase: number;
}

const HERO_LANTERNS: readonly HangingLanternSpec[] = [
  {
    id: 'vh-l1',
    tone: 'white',
    stringLength: 26,
    className: `${styles.lanternAnchor} ${styles.heroLanternLeftOuter}`,
    omega: 1.82,
    damping: 0.56,
    windGain: 1.05,
    phase: 0.4,
  },
  {
    id: 'vh-l2',
    tone: 'orange',
    stringLength: 52,
    className: `${styles.lanternAnchor} ${styles.heroLanternLeftInner}`,
    omega: 1.54,
    damping: 0.5,
    windGain: 1.2,
    phase: 1.9,
  },
  {
    id: 'vh-r1',
    tone: 'pink',
    stringLength: 34,
    className: `${styles.lanternAnchor} ${styles.heroLanternRightOuter}`,
    omega: 1.72,
    damping: 0.54,
    windGain: 1.1,
    phase: 3.2,
  },
];

const FOOTER_LANTERN: HangingLanternSpec = {
  id: 'vf-r1',
  tone: 'orange',
  stringLength: 24,
  className: `${styles.lanternAnchor} ${styles.footerLanternRight}`,
  omega: 1.66,
  damping: 0.55,
  windGain: 1.0,
  phase: 4.5,
};

const ALL_LANTERNS: readonly HangingLanternSpec[] = [...HERO_LANTERNS, FOOTER_LANTERN];

interface FlamePathNodes {
  outer: SVGPathElement | null;
  mid: SVGPathElement | null;
  core: SVGPathElement | null;
  glow: SVGCircleElement | null;
}

function buildFlamePath(wx: number, wy: number, w: number, h: number, bend: number): string {
  const tx = wx + bend;
  const ty = wy - h;
  const my = wy - h * 0.45;
  const cx = bend * 0.46;
  return `M ${wx.toFixed(2)} ${wy.toFixed(2)} C ${(wx - w).toFixed(2)} ${(wy - h * 0.25).toFixed(2)}, ${(wx - w * 0.78 + cx).toFixed(2)} ${my.toFixed(2)}, ${tx.toFixed(2)} ${ty.toFixed(2)} C ${(wx + w * 0.78 + cx).toFixed(2)} ${my.toFixed(2)}, ${(wx + w).toFixed(2)} ${(wy - h * 0.25).toFixed(2)}, ${wx.toFixed(2)} ${wy.toFixed(2)} Z`;
}

function VesakMoonGlow() {
  return (
    <div className={styles.moonWrap} aria-hidden="true">
      <svg className={styles.moonSvg} viewBox="0 0 220 220" fill="none">
        <defs>
          <radialGradient id="vesak-moon-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.65" />
            <stop offset="38%" stopColor="#F8E4A0" stopOpacity="0.22" />
            <stop offset="72%" stopColor="#F8E4A0" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#F8E4A0" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="vesak-moon-disc" cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#FFFDF8" />
            <stop offset="68%" stopColor="#F6EED8" />
            <stop offset="100%" stopColor="#DFD0AD" />
          </radialGradient>
        </defs>
        <circle cx="110" cy="110" r="108" fill="url(#vesak-moon-halo)" />
        <circle cx="110" cy="110" r="46" fill="url(#vesak-moon-disc)" />
        {/* Subtle lunar surface shading */}
        <circle cx="96" cy="98" r="9" fill="#D5C49E" opacity="0.28" />
        <circle cx="122" cy="108" r="12" fill="#D5C49E" opacity="0.22" />
        <circle cx="104" cy="124" r="7" fill="#D5C49E" opacity="0.24" />
        <circle cx="124" cy="92" r="5" fill="#D5C49E" opacity="0.2" />
      </svg>
    </div>
  );
}

/**
 * Restrained traditional Sri Lankan Buddhist flag decorative ribbon (බෞද්ධ කොඩි):
 * Blue, Yellow, Red, White, Orange, and combined five-colour sixth panel.
 */
function VesakBuddhistRibbon({ className }: { className: string }) {
  const flags = [
    { x: 18, y: 12, color: '#0052B4', alt: false },
    { x: 44, y: 17, color: '#FFD700', alt: true },
    { x: 70, y: 20, color: '#D80027', alt: false },
    { x: 96, y: 21, color: '#FFFDF5', alt: true },
    { x: 122, y: 18, color: '#FF7F00', alt: false },
    { x: 148, y: 13, color: 'combined', alt: true },
  ] as const;

  return (
    <div className={`${styles.ribbonWrap} ${className}`} aria-hidden="true">
      <svg className={styles.ribbonSvg} viewBox="0 0 185 44" fill="none">
        {/* Thin golden cord with subtle catenary curve */}
        <path d="M 2 5 Q 92 28, 182 4" stroke="#E6B653" strokeWidth="0.9" opacity="0.82" />
        {flags.map((flag, i) => (
          <g key={i} className={`${styles.ribbonFlag} ${flag.alt ? styles.ribbonFlagAlt : ''}`}>
            {flag.color === 'combined' ? (
              <g>
                <rect x={flag.x} y={flag.y} width="12" height="2.4" fill="#0052B4" />
                <rect x={flag.x} y={flag.y + 2.4} width="12" height="2.4" fill="#FFD700" />
                <rect x={flag.x} y={flag.y + 4.8} width="12" height="2.4" fill="#D80027" />
                <rect x={flag.x} y={flag.y + 7.2} width="12" height="2.4" fill="#FFFDF5" />
                <rect x={flag.x} y={flag.y + 9.6} width="12" height="2.4" fill="#FF7F00" />
                <rect
                  x={flag.x}
                  y={flag.y}
                  width="12"
                  height="12"
                  stroke="#E6B653"
                  strokeWidth="0.45"
                  fill="none"
                />
              </g>
            ) : (
              <path
                d={`M ${flag.x} ${flag.y} L ${flag.x + 12} ${flag.y} L ${flag.x + 11.4} ${flag.y + 12} L ${flag.x + 6} ${flag.y + 14.5} L ${flag.x + 0.6} ${flag.y + 12} Z`}
                fill={flag.color}
                stroke="#E6B653"
                strokeWidth="0.45"
              />
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

function VesakLotusDecoration({ idPrefix }: { idPrefix: string }) {
  return (
    <svg className={styles.lotusDecor} viewBox="0 0 80 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${idPrefix}-petal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFDF5" />
          <stop offset="70%" stopColor="#F5C6D8" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#E986A7" stopOpacity="0.65" />
        </linearGradient>
      </defs>
      {/* Soft lotus pad base */}
      <ellipse cx="40" cy="41" rx="31" ry="4.5" fill="#73924C" opacity="0.45" />
      {/* Outer petals */}
      <path
        d="M40 39C25 38 12 31 7 21C19 21 31 28 40 39Z"
        fill={`url(#${idPrefix}-petal)`}
        stroke="#E6B653"
        strokeWidth="0.85"
      />
      <path
        d="M40 39C55 38 68 31 73 21C61 21 49 28 40 39Z"
        fill={`url(#${idPrefix}-petal)`}
        stroke="#E6B653"
        strokeWidth="0.85"
      />
      {/* Mid petals */}
      <path
        d="M40 39C29 33 21 22 21 11C31 15 36 25 40 39Z"
        fill={`url(#${idPrefix}-petal)`}
        stroke="#E6B653"
        strokeWidth="0.9"
      />
      <path
        d="M40 39C51 33 59 22 59 11C49 15 44 25 40 39Z"
        fill={`url(#${idPrefix}-petal)`}
        stroke="#E6B653"
        strokeWidth="0.9"
      />
      {/* Center upright petal */}
      <path
        d="M40 6C34 16 33 27 40 39C47 27 46 16 40 6Z"
        fill="#FFFDF5"
        stroke="#F8E4A0"
        strokeWidth="1"
      />
      <circle cx="40" cy="36" r="2.2" fill="#F8E4A0" opacity="0.85" />
    </svg>
  );
}

interface VesakOilLampProps {
  idPrefix: string;
  onBindFlame: (nodes: FlamePathNodes) => void;
}

/** Traditional Sri Lankan Pahan (පහන) clay/brass oil lamp with stationary bowl & wick-anchored flame. */
function VesakOilLamp({ idPrefix, onBindFlame }: VesakOilLampProps) {
  const nodesRef = useRef<FlamePathNodes>({ outer: null, mid: null, core: null, glow: null });

  useEffect(() => {
    onBindFlame(nodesRef.current);
  }, [onBindFlame]);

  return (
    <svg className={styles.pahanDecor} viewBox="0 0 56 50" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${idPrefix}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF4A3" stopOpacity="0.62" />
          <stop offset="55%" stopColor="#FFAA19" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#FFAA19" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${idPrefix}-bowl`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D18A3B" />
          <stop offset="55%" stopColor="#A65522" />
          <stop offset="100%" stopColor="#6B2E0E" />
        </linearGradient>
      </defs>

      {/* Soft ambient light */}
      <circle
        ref={(el) => {
          nodesRef.current.glow = el;
        }}
        cx="28"
        cy="19"
        r="19"
        fill={`url(#${idPrefix}-glow)`}
      />

      {/* Wick-anchored 3-layer procedural flame */}
      <path
        ref={(el) => {
          nodesRef.current.outer = el;
        }}
        d={buildFlamePath(28, 28.5, 5.2, 16.5, 0)}
        fill="#FF8700"
      />
      <path
        ref={(el) => {
          nodesRef.current.mid = el;
        }}
        d={buildFlamePath(28, 28.2, 3.2, 11.2, 0)}
        fill="#FFD43B"
      />
      <path
        ref={(el) => {
          nodesRef.current.core = el;
        }}
        d={buildFlamePath(28, 28, 1.6, 6.2, 0)}
        fill="#FFFDE8"
      />

      {/* Stationary clay/brass Pahan bowl */}
      <line
        x1="28"
        y1="28"
        x2="28"
        y2="31"
        stroke="#3B1809"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <ellipse cx="28" cy="31.5" rx="16.5" ry="3.4" fill="#6B2E0E" />
      <path
        d="M10.5 31.5C12.5 41 19 45 28 45C37 45 43.5 41 45.5 31.5Z"
        fill={`url(#${idPrefix}-bowl)`}
        stroke="#E6B653"
        strokeWidth="0.7"
      />
      {/* Golden rim reflection */}
      <ellipse
        cx="28"
        cy="31.5"
        rx="17.5"
        ry="2.2"
        stroke="#F8E4A0"
        strokeWidth="0.9"
        fill="none"
      />
      <ellipse cx="28" cy="45.2" rx="8.5" ry="1.6" fill="#6B2E0E" />
    </svg>
  );
}

/**
 * Website-wide Sri Lankan Vesak decorative layer portaled into Hero and Footer:
 * Full moon background glow, hanging Atapattam lanterns with pendulum & fringe physics,
 * Buddhist flag decorative ribbons, lotus flowers, and flickering Pahan oil lamps.
 */
export function VesakTheme({ pathname }: { pathname: string }) {
  const [targets, setTargets] = useState<{ hero: Element | null; footer: Element | null }>({
    hero: null,
    footer: null,
  });

  const lanternAnchorRefs = useRef<Array<HTMLDivElement | null>>([]);
  const lanternBodyRefs = useRef<Array<SVGGElement | null>>([]);
  const lanternFringeRefs = useRef<Array<SVGGElement | null>>([]);
  const lanternGlowRefs = useRef<Array<SVGCircleElement | null>>([]);
  const flamesRef = useRef<Array<FlamePathNodes | null>>([null, null, null]);

  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setTargets({
        hero: document.querySelector('section.hero'),
        footer: document.querySelector('footer.site-footer'),
      }),
    );
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  useEffect(() => {
    if (!targets.hero && !targets.footer) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const count = ALL_LANTERNS.length;
    const angle = new Float32Array(count);
    const vel = new Float32Array(count);
    const fringeAngle = new Float32Array(count);
    const fringeVel = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      angle[i] = Math.sin(ALL_LANTERNS[i]!.phase) * 2.0;
    }

    let lastPtrX: number | null = null;
    let lastPtrTime = 0;

    const onPointerMove = (event: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(8, now - lastPtrTime);
      const rawVx = lastPtrX === null ? 0 : (event.clientX - lastPtrX) / dt;
      lastPtrX = event.clientX;
      lastPtrTime = now;

      const clampedVx = Math.max(-1.8, Math.min(1.8, rawVx));
      const impulse = event.pointerType === 'touch' ? 7 : 11;

      for (let i = 0; i < count; i += 1) {
        const el = lanternAnchorRefs.current[i];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.bottom < 0 || rect.top > window.innerHeight) continue;
        const dx = event.clientX - (rect.left + rect.width * 0.5);
        const dy = event.clientY - (rect.top + rect.height * 0.5);
        const dist = Math.hypot(dx, dy);
        if (dist < 160) {
          const proximity = 1 - dist / 160;
          vel[i] += clampedVx * impulse * proximity * proximity;
        }
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });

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

      const breeze =
        Math.sin(elapsed * 0.48) * 1.2 +
        Math.sin(elapsed * 1.05 + 0.8) * 0.55 +
        Math.sin(elapsed * 0.2) * 0.7;

      for (let i = 0; i < count; i += 1) {
        const cfg = ALL_LANTERNS[i]!;
        const localWind = (breeze + Math.sin(elapsed * 0.75 + cfg.phase) * 0.75) * cfg.windGain;

        const restoring = -cfg.omega * cfg.omega * angle[i]!;
        const drag = -cfg.damping * vel[i]!;
        vel[i] += (restoring + drag + localWind * 1.8) * dt;
        angle[i] += vel[i]! * dt;

        if (angle[i]! > 5.5) {
          angle[i] = 5.5;
          vel[i] *= -0.35;
        } else if (angle[i]! < -5.5) {
          angle[i] = -5.5;
          vel[i] *= -0.35;
        }

        const targetFringe = -angle[i]! * 0.6 + Math.sin(elapsed * 2.1 + cfg.phase) * 1.5;
        fringeVel[i] += (16 * (targetFringe - fringeAngle[i]!) - 3.4 * fringeVel[i]!) * dt;
        fringeAngle[i] += fringeVel[i]! * dt;

        const body = lanternBodyRefs.current[i];
        if (body) body.style.transform = `rotate(${angle[i]!.toFixed(2)}deg)`;
        const fringe = lanternFringeRefs.current[i];
        if (fringe) fringe.style.transform = `rotate(${fringeAngle[i]!.toFixed(2)}deg)`;
        const glow = lanternGlowRefs.current[i];
        if (glow) {
          glow.style.opacity = (0.8 + 0.2 * Math.sin(elapsed * 1.7 + cfg.phase * 1.5)).toFixed(3);
        }
      }

      // Procedural Pahan oil lamp flames (wick-anchored, stationary bowls)
      for (let i = 0; i < flamesRef.current.length; i += 1) {
        const nodes = flamesRef.current[i];
        if (!nodes) continue;
        const p = i * 2.1 + 0.7;
        const sway = Math.sin(elapsed * 4.3 + p) * 0.9 + Math.sin(elapsed * 8.1 + p * 1.4) * 0.45;
        const stretch =
          1 + Math.sin(elapsed * 5.2 + p) * 0.08 + Math.sin(elapsed * 11.3 + p) * 0.04;
        if (nodes.outer) {
          nodes.outer.setAttribute('d', buildFlamePath(28, 28.5, 5.2, 16.5 * stretch, sway));
        }
        if (nodes.mid) {
          nodes.mid.setAttribute(
            'd',
            buildFlamePath(28, 28.2, 3.2, 11.2 * (0.96 + stretch * 0.04), sway * 0.7),
          );
        }
        if (nodes.core) {
          nodes.core.setAttribute('d', buildFlamePath(28, 28, 1.6, 6.2 * stretch, sway * 0.35));
        }
        if (nodes.glow) {
          nodes.glow.style.opacity = (0.78 + 0.22 * Math.sin(elapsed * 4.9 + p)).toFixed(3);
        }
      }
    };

    frameId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [targets]);

  const renderLantern = (spec: HangingLanternSpec, index: number) => (
    <div
      key={spec.id}
      ref={(el) => {
        lanternAnchorRefs.current[index] = el;
      }}
      className={spec.className}
    >
      <VesakLantern
        idPrefix={spec.id}
        tone={spec.tone}
        stringLength={spec.stringLength}
        className={styles.lanternSvg}
        bodyRef={(el) => {
          lanternBodyRefs.current[index] = el;
        }}
        fringeRef={(el) => {
          lanternFringeRefs.current[index] = el;
        }}
        glowRef={(el) => {
          lanternGlowRefs.current[index] = el;
        }}
      />
    </div>
  );

  return (
    <>
      {targets.hero &&
        createPortal(
          <div className={styles.heroLayer} aria-hidden="true" data-vesak-layer="hero">
            <VesakMoonGlow />
            <VesakBuddhistRibbon className={styles.ribbonHeroLeft} />
            <VesakBuddhistRibbon className={styles.ribbonHeroRight} />
            {HERO_LANTERNS.map((spec, idx) => renderLantern(spec, idx))}
            <div className={`${styles.cornerCluster} ${styles.cornerLeft}`}>
              <VesakLotusDecoration idPrefix="vh-lotus-l" />
              <VesakOilLamp
                idPrefix="vh-pahan-l"
                onBindFlame={(nodes) => {
                  flamesRef.current[0] = nodes;
                }}
              />
            </div>
            <div className={`${styles.cornerCluster} ${styles.cornerRight}`}>
              <VesakOilLamp
                idPrefix="vh-pahan-r"
                onBindFlame={(nodes) => {
                  flamesRef.current[1] = nodes;
                }}
              />
              <VesakLotusDecoration idPrefix="vh-lotus-r" />
            </div>
          </div>,
          targets.hero,
        )}

      {targets.footer &&
        createPortal(
          <div className={styles.footerLayer} aria-hidden="true" data-vesak-layer="footer">
            <VesakBuddhistRibbon className={styles.ribbonFooterLeft} />
            {renderLantern(FOOTER_LANTERN, HERO_LANTERNS.length)}
            <div className={`${styles.cornerCluster} ${styles.cornerRight}`}>
              <VesakOilLamp
                idPrefix="vf-pahan-r"
                onBindFlame={(nodes) => {
                  flamesRef.current[2] = nodes;
                }}
              />
              <VesakLotusDecoration idPrefix="vf-lotus-r" />
            </div>
          </div>,
          targets.footer,
        )}
    </>
  );
}
