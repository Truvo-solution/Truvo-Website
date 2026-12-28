'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './PongalTheme.module.css';

interface FlameNodes {
  outer: SVGPathElement | null;
  mid: SVGPathElement | null;
  core: SVGPathElement | null;
  glow: SVGCircleElement | null;
}

function buildFlame(wx: number, wy: number, w: number, h: number, bend: number): string {
  const tx = wx + bend;
  const ty = wy - h;
  const my = wy - h * 0.45;
  const cx = bend * 0.45;
  return `M ${wx.toFixed(2)} ${wy.toFixed(2)} C ${(wx - w).toFixed(2)} ${(wy - h * 0.25).toFixed(2)}, ${(wx - w * 0.78 + cx).toFixed(2)} ${my.toFixed(2)}, ${tx.toFixed(2)} ${ty.toFixed(2)} C ${(wx + w * 0.78 + cx).toFixed(2)} ${my.toFixed(2)}, ${(wx + w).toFixed(2)} ${(wy - h * 0.25).toFixed(2)}, ${wx.toFixed(2)} ${wy.toFixed(2)} Z`;
}

function PongalKolam() {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <div className={styles.kolamWrap} aria-hidden="true">
      <svg className={styles.kolamSvg} viewBox="0 0 320 96" fill="none">
        <g transform="translate(160 54) scale(1 0.42)">
          <circle cx="0" cy="0" r="78" stroke="#F8E7AC" strokeWidth="1.4" strokeDasharray="4 6" />
          <circle cx="0" cy="0" r="56" stroke="#FFD978" strokeWidth="1.2" />
          <circle cx="0" cy="0" r="24" stroke="#FFF5DC" strokeWidth="1.3" />
          {petals.map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <path
                d="M 0 -24 C 16 -42, 16 -62, 0 -76 C -16 -62, -16 -42, 0 -24 Z"
                stroke="#FFF5DC"
                strokeWidth="1.4"
                fill="rgba(255, 217, 120, 0.08)"
              />
              <circle cx="0" cy="-86" r="2.6" fill="#FFD978" />
              <circle cx="0" cy="-48" r="2.2" fill="#FFF5DC" />
            </g>
          ))}
          <circle cx="0" cy="0" r="6" fill="#FFB800" />
        </g>
      </svg>
    </div>
  );
}

function PongalGarland({
  className,
  onBindLeaf,
}: {
  className: string;
  onBindLeaf: (el: SVGGElement | null) => void;
}) {
  const leaves = [24, 54, 84, 114, 144, 174, 204, 234];
  const marigolds = [39, 99, 159, 219];

  return (
    <div className={`${styles.garlandWrap} ${className}`} aria-hidden="true">
      <svg className={styles.garlandSvg} viewBox="0 0 264 56" fill="none">
        <path d="M 2 6 Q 132 28, 262 6" stroke="#E8B955" strokeWidth="1.4" strokeLinecap="round" />
        <g ref={onBindLeaf} style={{ transformOrigin: '132px 12px' }}>
          {leaves.map((x, idx) => {
            const curveY = 8 + Math.sin(((x - 2) / 260) * Math.PI) * 11;
            return (
              <g key={x} transform={`translate(${x} ${curveY.toFixed(1)})`}>
                <path
                  d="M 0 0 C 5.5 6, 6.2 16, 0 25 C -6.2 16, -5.5 6, 0 0 Z"
                  fill={idx % 2 === 0 ? '#5D9225' : '#6FA42E'}
                  stroke="#3E6B15"
                  strokeWidth="0.6"
                />
                <line x1="0" y1="2" x2="0" y2="22" stroke="#A7D458" strokeWidth="0.65" />
              </g>
            );
          })}
          {marigolds.map((x, idx) => {
            const curveY = 9 + Math.sin(((x - 2) / 260) * Math.PI) * 11;
            const fillOuter = idx % 2 === 0 ? '#FF8C00' : '#FFB800';
            const fillInner = idx % 2 === 0 ? '#FFB800' : '#FFD978';
            return (
              <g key={x} transform={`translate(${x} ${(curveY + 5).toFixed(1)})`}>
                <circle cx="0" cy="0" r="7.2" fill={fillOuter} />
                <circle cx="-3.2" cy="-2.2" r="3" fill={fillInner} opacity="0.88" />
                <circle cx="3.2" cy="-2.2" r="3" fill={fillInner} opacity="0.88" />
                <circle cx="0" cy="3" r="3" fill={fillInner} opacity="0.88" />
                <circle cx="0" cy="0" r="2.4" fill="#FFF3C4" />
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

function PongalPotIllustration() {
  return (
    <svg className={styles.potSvg} viewBox="0 0 132 118" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="pf-pot-clay" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D66D34" />
          <stop offset="55%" stopColor="#BC5427" />
          <stop offset="100%" stopColor="#7E2B10" />
        </linearGradient>
        <linearGradient id="pf-pot-turmeric" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7CB538" />
          <stop offset="100%" stopColor="#46731A" />
        </linearGradient>
      </defs>

      <g stroke="#FFF5DC" strokeWidth="1.8" strokeLinecap="round" fill="none">
        <path className={styles.steamWisp} d="M 54 34 C 49 26, 57 18, 52 9" opacity="0.58" />
        <path
          className={`${styles.steamWisp} ${styles.steamWispMid}`}
          d="M 66 30 C 71 21, 63 13, 68 4"
          opacity="0.65"
        />
        <path
          className={`${styles.steamWisp} ${styles.steamWispLate}`}
          d="M 78 35 C 74 26, 82 19, 77 10"
          opacity="0.54"
        />
      </g>

      <path d="M 38 66 C 18 58, 10 42, 8 28 C 22 34, 34 46, 44 62 Z" fill="url(#pf-pot-turmeric)" />
      <path
        d="M 94 66 C 114 58, 122 42, 124 28 C 110 34, 98 46, 88 62 Z"
        fill="url(#pf-pot-turmeric)"
      />
      <path d="M 10 30 Q 24 44, 40 62" stroke="#B6DF68" strokeWidth="0.9" fill="none" />
      <path d="M 122 30 Q 108 44, 92 62" stroke="#B6DF68" strokeWidth="0.9" fill="none" />

      <path
        d="M 42 54 C 24 68, 24 98, 48 106 L 84 106 C 108 98, 108 68, 90 54 Z"
        fill="url(#pf-pot-clay)"
        stroke="#7E2B10"
        strokeWidth="1"
      />
      <path d="M 32 76 Q 66 84, 100 76" stroke="#FFD978" strokeWidth="2.4" fill="none" />
      <path
        d="M 34 83 Q 66 90, 98 83"
        stroke="#FFF5DC"
        strokeWidth="1.2"
        strokeDasharray="4 4"
        fill="none"
      />
      <path d="M 41 56 Q 66 62, 91 56" stroke="#FFB800" strokeWidth="2.2" fill="none" />
      <ellipse
        cx="66"
        cy="60"
        rx="5.5"
        ry="3.2"
        fill="#E69A00"
        stroke="#FFD978"
        strokeWidth="0.7"
      />
      <rect
        x="40"
        y="47"
        width="52"
        height="8"
        rx="4"
        fill="#D66D34"
        stroke="#F8E7AC"
        strokeWidth="0.8"
      />

      <g className={styles.milkFoam}>
        <path
          d="M 42 48 C 44 37, 54 34, 60 39 C 64 32, 74 32, 78 39 C 84 35, 90 39, 90 48 Z"
          fill="#FFF8EA"
        />
        <path d="M 46 48 C 44 57, 46 65, 49 65 C 52 65, 51 56, 52 48 Z" fill="#FFF5DC" />
        <path d="M 75 48 C 74 58, 76 68, 79 68 C 82 68, 82 58, 82 48 Z" fill="#FFF5DC" />
      </g>

      <g transform="translate(88 86)">
        <circle cx="16" cy="14" r="10.5" fill="#6A381A" stroke="#47220D" strokeWidth="0.9" />
        <ellipse
          cx="18"
          cy="14"
          rx="7.2"
          ry="8.5"
          fill="#FFFDF7"
          stroke="#8C4E27"
          strokeWidth="1.3"
        />
        <ellipse cx="19" cy="14" rx="4.2" ry="5.5" fill="#EAE2D0" opacity="0.65" />
      </g>
      <g transform="translate(20 92)">
        <ellipse cx="11" cy="9" rx="9" ry="4.2" transform="rotate(-14 11 9)" fill="#E3970A" />
        <ellipse cx="16" cy="12" rx="6" ry="3" transform="rotate(12 16 12)" fill="#FFB800" />
      </g>
    </svg>
  );
}

function PongalKuthuvilakku({ onBindFlame }: { onBindFlame: (nodes: FlameNodes) => void }) {
  const nodesRef = useRef<FlameNodes>({ outer: null, mid: null, core: null, glow: null });

  useEffect(() => {
    onBindFlame(nodesRef.current);
  }, [onBindFlame]);

  return (
    <svg className={styles.kuthuvilakkuSvg} viewBox="0 0 44 82" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="pf-lamp-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF4A3" stopOpacity="0.68" />
          <stop offset="58%" stopColor="#FFB800" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFB800" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pf-lamp-brass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#B87A1E" />
          <stop offset="48%" stopColor="#F5CA5B" />
          <stop offset="100%" stopColor="#9A6114" />
        </linearGradient>
      </defs>

      <circle
        ref={(el) => {
          nodesRef.current.glow = el;
        }}
        cx="22"
        cy="18"
        r="16"
        fill="url(#pf-lamp-glow)"
      />
      <path
        ref={(el) => {
          nodesRef.current.outer = el;
        }}
        d={buildFlame(22, 26, 4.4, 14, 0)}
        fill="#FF8700"
      />
      <path
        ref={(el) => {
          nodesRef.current.mid = el;
        }}
        d={buildFlame(22, 25.8, 2.7, 9.6, 0)}
        fill="#FFD43B"
      />
      <path
        ref={(el) => {
          nodesRef.current.core = el;
        }}
        d={buildFlame(22, 25.5, 1.3, 5.2, 0)}
        fill="#FFFDE8"
      />
      <path d="M 10 28 C 12 35, 32 35, 34 28 Z" fill="url(#pf-lamp-brass)" />
      <ellipse cx="22" cy="28" rx="12" ry="2.2" fill="#FFD978" />
      <rect x="19.5" y="34" width="5" height="32" rx="2" fill="url(#pf-lamp-brass)" />
      <ellipse cx="22" cy="46" rx="5.5" ry="2.2" fill="#F5CA5B" />
      <ellipse cx="22" cy="56" rx="4.5" ry="1.8" fill="#E0A535" />
      <path d="M 12 72 C 15 66, 29 66, 32 72 L 35 76 L 9 76 Z" fill="url(#pf-lamp-brass)" />
      <ellipse cx="22" cy="76.5" rx="13.5" ry="2" fill="#8C5610" />
    </svg>
  );
}

function PongalSugarcaneAndPaddy({
  onBindCane,
  onBindPaddy,
}: {
  onBindCane: (el: SVGGElement | null) => void;
  onBindPaddy: (el: SVGGElement | null) => void;
}) {
  return (
    <svg className={styles.sugarcaneSvg} viewBox="0 0 120 128" fill="none" aria-hidden="true">
      <g ref={onBindPaddy} style={{ transformOrigin: '36px 124px' }}>
        <path d="M 34 124 Q 26 84, 14 48" stroke="#D8A73A" strokeWidth="1.6" fill="none" />
        <path d="M 40 124 Q 36 82, 28 38" stroke="#E8B94A" strokeWidth="1.7" fill="none" />
        <path d="M 44 124 Q 46 86, 44 46" stroke="#CFA034" strokeWidth="1.5" fill="none" />
        <g fill="#FFD978" stroke="#B8831C" strokeWidth="0.4">
          <ellipse cx="14" cy="46" rx="2.5" ry="5" transform="rotate(-24 14 46)" />
          <ellipse cx="18" cy="54" rx="2.4" ry="4.6" transform="rotate(-18 18 54)" />
          <ellipse cx="11" cy="56" rx="2.2" ry="4.4" transform="rotate(-34 11 56)" />
          <ellipse cx="28" cy="36" rx="2.6" ry="5.4" transform="rotate(-10 28 36)" />
          <ellipse cx="24" cy="45" rx="2.3" ry="4.6" transform="rotate(-22 24 45)" />
          <ellipse cx="32" cy="45" rx="2.3" ry="4.6" transform="rotate(6 32 45)" />
          <ellipse cx="44" cy="44" rx="2.4" ry="5" transform="rotate(4 44 44)" />
          <ellipse cx="40" cy="53" rx="2.2" ry="4.5" transform="rotate(-12 40 53)" />
        </g>
      </g>

      <g ref={onBindCane} style={{ transformOrigin: '78px 124px' }}>
        <g transform="rotate(-6 74 124)">
          <rect
            x="64"
            y="26"
            width="9"
            height="98"
            rx="3"
            fill="#7FB536"
            stroke="#4D7A18"
            strokeWidth="0.9"
          />
          <line x1="64" y1="48" x2="73" y2="48" stroke="#DDF096" strokeWidth="1.6" />
          <line x1="64" y1="72" x2="73" y2="72" stroke="#DDF096" strokeWidth="1.6" />
          <line x1="64" y1="96" x2="73" y2="96" stroke="#DDF096" strokeWidth="1.6" />
          <path d="M 68 28 Q 52 10, 32 14 Q 52 20, 66 32 Z" fill="#669B28" />
          <path d="M 70 28 Q 84 6, 102 10 Q 86 18, 72 32 Z" fill="#8DBE3F" />
        </g>
        <g transform="rotate(7 88 124)">
          <rect
            x="82"
            y="34"
            width="9"
            height="90"
            rx="3"
            fill="#6FA42E"
            stroke="#466F15"
            strokeWidth="0.9"
          />
          <line x1="82" y1="56" x2="91" y2="56" stroke="#DDF096" strokeWidth="1.6" />
          <line x1="82" y1="80" x2="91" y2="80" stroke="#DDF096" strokeWidth="1.6" />
          <line x1="82" y1="104" x2="91" y2="104" stroke="#DDF096" strokeWidth="1.6" />
          <path d="M 86 36 Q 72 16, 56 18 Q 72 26, 84 40 Z" fill="#5A8C22" />
          <path d="M 88 36 Q 104 16, 118 24 Q 102 28, 90 40 Z" fill="#8DBE3F" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Footer-only Thai Pongal decorative layer portaled into `footer.site-footer`:
 * Hanging mango leaf & marigold garlands, subtle Tamil Kolam floor pattern,
 * overflowing Pongal pot with steam/coconut/turmeric leaves, flickering Kuthuvilakku lamp,
 * and swaying sugarcane & golden paddy stalks.
 */
export function PongalTheme({ pathname }: { pathname: string }) {
  const [footer, setFooter] = useState<Element | null>(null);
  const swayRefs = useRef<Array<SVGGElement | null>>([]);
  const flameRef = useRef<FlameNodes | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setFooter(document.querySelector('footer.site-footer')),
    );
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  useEffect(() => {
    if (!footer) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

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

      for (let i = 0; i < swayRefs.current.length; i += 1) {
        const el = swayRefs.current[i];
        if (!el) continue;
        const phase = i * 1.15 + 0.3;
        const amp = i < 2 ? 1.8 : 2.6;
        const deg =
          Math.sin(elapsed * 0.9 + phase) * amp + Math.sin(elapsed * 1.8 + phase) * (amp * 0.35);
        el.style.transform = `rotate(${deg.toFixed(2)}deg)`;
      }

      const nodes = flameRef.current;
      if (nodes) {
        const sway = Math.sin(elapsed * 4.6) * 0.85 + Math.sin(elapsed * 8.4 + 1.1) * 0.4;
        const stretch = 1 + Math.sin(elapsed * 5.4) * 0.08;
        if (nodes.outer) {
          nodes.outer.setAttribute('d', buildFlame(22, 26, 4.4, 14 * stretch, sway));
        }
        if (nodes.mid) {
          nodes.mid.setAttribute('d', buildFlame(22, 25.8, 2.7, 9.6 * stretch, sway * 0.7));
        }
        if (nodes.core) {
          nodes.core.setAttribute('d', buildFlame(22, 25.5, 1.3, 5.2 * stretch, sway * 0.35));
        }
        if (nodes.glow) {
          nodes.glow.style.opacity = (0.76 + 0.24 * Math.sin(elapsed * 4.8)).toFixed(3);
        }
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [footer]);

  if (!footer) return null;

  return createPortal(
    <div className={styles.footerLayer} aria-hidden="true" data-pongal-layer="footer">
      <PongalGarland
        className={styles.garlandLeft}
        onBindLeaf={(el) => {
          swayRefs.current[0] = el;
        }}
      />
      <PongalGarland
        className={styles.garlandRight}
        onBindLeaf={(el) => {
          swayRefs.current[1] = el;
        }}
      />
      <PongalKolam />
      <div className={styles.potCluster}>
        <PongalPotIllustration />
        <PongalKuthuvilakku
          onBindFlame={(nodes) => {
            flameRef.current = nodes;
          }}
        />
      </div>
      <div className={styles.harvestCluster}>
        <PongalSugarcaneAndPaddy
          onBindCane={(el) => {
            swayRefs.current[2] = el;
          }}
          onBindPaddy={(el) => {
            swayRefs.current[3] = el;
          }}
        />
      </div>
    </div>,
    footer,
  );
}
