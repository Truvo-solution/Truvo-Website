'use client';

import type { Ref } from 'react';

export type VesakLanternTone = 'white' | 'orange' | 'pink';

export interface VesakLanternProps {
  idPrefix: string;
  tone: VesakLanternTone;
  /** Suspension string length above the crown ring in SVG units. */
  stringLength?: number;
  /** Optional ref attached to the entire swinging lantern group (anchored at top of string). */
  bodyRef?: Ref<SVGGElement>;
  /** Optional ref attached to the lower paper fringes for lagging flutter physics. */
  fringeRef?: Ref<SVGGElement>;
  /** Optional ref attached to the internal glow halo for soft light breathing. */
  glowRef?: Ref<SVGCircleElement>;
  className?: string;
}

const PALETTE: Record<
  VesakLanternTone,
  {
    core: string;
    lit: string;
    mid: string;
    shade: string;
    frame: string;
    halo: string;
    fringeA: string;
    fringeB: string;
  }
> = {
  white: {
    core: '#FFFBE8',
    lit: '#FFF3C5',
    mid: '#F4DFA0',
    shade: '#D9B96D',
    frame: '#E6B653',
    halo: '#FFF3C5',
    fringeA: '#FFF3C5',
    fringeB: '#E6B653',
  },
  orange: {
    core: '#FFF2B2',
    lit: '#FFD65A',
    mid: '#FFAA19',
    shade: '#DE8100',
    frame: '#F4C152',
    halo: '#FFAA19',
    fringeA: '#FFD65A',
    fringeB: '#FFAA19',
  },
  pink: {
    core: '#FFF2F6',
    lit: '#FFE1E8',
    mid: '#FFB9CB',
    shade: '#E986A7',
    frame: '#F0C571',
    halo: '#FFB9CB',
    fringeA: '#FFE1E8',
    fringeB: '#E986A7',
  },
};

/**
 * Traditional Sri Lankan Atapattam (අටපට්ටම්) Vesak Kudu lantern SVG.
 * Octagonal bamboo skeleton, translucent faceted paper panels, warm internal
 * illumination, and independent decorative paper fringes (රැළි).
 */
export function VesakLantern({
  idPrefix,
  tone,
  stringLength = 22,
  bodyRef,
  fringeRef,
  glowRef,
  className,
}: VesakLanternProps) {
  const c = PALETTE[tone];
  const cy = stringLength + 34; // Center Y of the Atapattam octagon (radius ~26)
  const topY = stringLength + 8;
  const botY = cy + 26;

  return (
    <svg
      className={className}
      viewBox={`0 0 80 ${botY + 56}`}
      fill="none"
      aria-hidden="true"
      overflow="visible"
    >
      <defs>
        <radialGradient id={`${idPrefix}-core`} cx="50%" cy="48%" r="54%">
          <stop offset="0%" stopColor={c.core} stopOpacity="1" />
          <stop offset="48%" stopColor={c.lit} stopOpacity="0.96" />
          <stop offset="82%" stopColor={c.mid} stopOpacity="0.92" />
          <stop offset="100%" stopColor={c.shade} stopOpacity="0.9" />
        </radialGradient>
        <radialGradient id={`${idPrefix}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={c.halo} stopOpacity="0.58" />
          <stop offset="52%" stopColor={c.mid} stopOpacity="0.22" />
          <stop offset="100%" stopColor={c.mid} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${idPrefix}-side`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c.lit} stopOpacity="0.88" />
          <stop offset="100%" stopColor={c.shade} stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-fringe`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.fringeA} stopOpacity="0.94" />
          <stop offset="65%" stopColor={c.fringeB} stopOpacity="0.72" />
          <stop offset="100%" stopColor={c.fringeB} stopOpacity="0" />
        </linearGradient>
      </defs>

      <g ref={bodyRef} style={{ transformOrigin: '40px 0px' }}>
        {/* Golden suspension string */}
        <line
          x1="40"
          y1="0"
          x2="40"
          y2={topY}
          stroke="#E6B653"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        {/* Top brass hanging ring & knot */}
        <circle cx="40" cy={topY - 2} r="2.2" stroke="#F8E4A0" strokeWidth="1" fill="none" />
        <circle cx="40" cy={topY + 1} r="1.6" fill="#E6B653" />

        {/* Soft glowing outer halo */}
        <circle ref={glowRef} cx="40" cy={cy} r="36" fill={`url(#${idPrefix}-halo)`} />

        {/* Lower decorative paper fringes (රැළි) with independent pivot */}
        <g ref={fringeRef} style={{ transformOrigin: `40px ${botY}px` }}>
          {/* Outer delicate tails */}
          <path
            d={`M 26 ${botY - 3} Q 23 ${botY + 18}, 21 ${botY + 34} L 24.2 ${botY + 32} Q 26 ${botY + 16}, 28.5 ${botY - 2} Z`}
            fill={`url(#${idPrefix}-fringe)`}
            opacity="0.78"
          />
          <path
            d={`M 54 ${botY - 3} Q 57 ${botY + 18}, 59 ${botY + 34} L 55.8 ${botY + 32} Q 54 ${botY + 16}, 51.5 ${botY - 2} Z`}
            fill={`url(#${idPrefix}-fringe)`}
            opacity="0.78"
          />
          {/* Inner mid tails */}
          <path
            d={`M 33 ${botY - 1} Q 31.5 ${botY + 22}, 30.5 ${botY + 42} L 34 ${botY + 39.5} Q 35 ${botY + 20}, 36.2 ${botY - 1} Z`}
            fill={`url(#${idPrefix}-fringe)`}
            opacity="0.88"
          />
          <path
            d={`M 47 ${botY - 1} Q 48.5 ${botY + 22}, 49.5 ${botY + 42} L 46 ${botY + 39.5} Q 45 ${botY + 20}, 43.8 ${botY - 1} Z`}
            fill={`url(#${idPrefix}-fringe)`}
            opacity="0.88"
          />
          {/* Center longest ribbon tail */}
          <path
            d={`M 38 ${botY} Q 37.6 ${botY + 25}, 38.2 ${botY + 50} L 40 ${botY + 46} L 41.8 ${botY + 50} Q 42.4 ${botY + 25}, 42 ${botY} Z`}
            fill={`url(#${idPrefix}-fringe)`}
          />
          {/* Bottom golden tassel bead */}
          <circle
            cx="40"
            cy={botY + 1.5}
            r="2.1"
            fill="#F8E4A0"
            stroke="#C78935"
            strokeWidth="0.6"
          />
        </g>

        {/* Traditional 8-sided Atapattam lantern body */}
        {/* Outer octagonal silhouette */}
        <polygon
          points={`40,${cy - 26} 57,${cy - 18} 65,${cy} 57,${cy + 18} 40,${cy + 26} 23,${cy + 18} 15,${cy} 23,${cy - 18}`}
          fill={`url(#${idPrefix}-core)`}
          stroke={c.frame}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />

        {/* Four outer triangular corner facets (natural depth shading) */}
        <polygon
          points={`40,${cy - 26} 57,${cy - 18} 51,${cy - 11} 40,${cy - 15}`}
          fill={`url(#${idPrefix}-side)`}
          opacity="0.52"
        />
        <polygon
          points={`65,${cy} 57,${cy + 18} 51,${cy + 11} 54,${cy}`}
          fill={c.shade}
          opacity="0.38"
        />
        <polygon
          points={`40,${cy + 26} 23,${cy + 18} 29,${cy + 11} 40,${cy + 15}`}
          fill={c.shade}
          opacity="0.42"
        />
        <polygon
          points={`15,${cy} 23,${cy - 18} 29,${cy - 11} 26,${cy}`}
          fill={c.lit}
          opacity="0.34"
        />

        {/* Inner illuminated Atapattam square & rotated diamond frames (bamboo lattice) */}
        <polygon
          points={`29,${cy - 11} 51,${cy - 11} 51,${cy + 11} 29,${cy + 11}`}
          fill={c.core}
          fillOpacity="0.34"
          stroke={c.frame}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <polygon
          points={`40,${cy - 15.5} 55.5,${cy} 40,${cy + 15.5} 24.5,${cy}`}
          fill={c.core}
          fillOpacity="0.28"
          stroke={c.frame}
          strokeWidth="0.85"
          strokeLinejoin="round"
        />

        {/* Diagonal bamboo structural lines connecting outer vertices to inner lattice */}
        <g stroke={c.frame} strokeWidth="0.72" opacity="0.88">
          <line x1="40" y1={cy - 26} x2="40" y2={cy - 15.5} />
          <line x1="57" y1={cy - 18} x2="51" y2={cy - 11} />
          <line x1="65" y1={cy} x2="55.5" y2={cy} />
          <line x1="57" y1={cy + 18} x2="51" y2={cy + 11} />
          <line x1="40" y1={cy + 26} x2="40" y2={cy + 15.5} />
          <line x1="23" y1={cy + 18} x2="29" y2={cy + 11} />
          <line x1="15" y1={cy} x2="24.5" y2={cy} />
          <line x1="23" y1={cy - 18} x2="29" y2={cy - 11} />
          {/* Inner cross-ribs */}
          <line x1="29" y1={cy - 11} x2="51" y2={cy + 11} opacity="0.42" />
          <line x1="51" y1={cy - 11} x2="29" y2={cy + 11} opacity="0.42" />
        </g>

        {/* Warm candle glow center inside translucent paper */}
        <circle cx="40" cy={cy} r="6.8" fill={c.core} opacity="0.85" />
        <circle cx="40" cy={cy} r="3.1" fill="#FFFFFF" opacity="0.92" />

        {/* Small golden decorative crown tips at the 8 outer corners */}
        <g fill="#F8E4A0" opacity="0.9">
          <circle cx="40" cy={cy - 26} r="1.2" />
          <circle cx="57" cy={cy - 18} r="1.05" />
          <circle cx="65" cy={cy} r="1.2" />
          <circle cx="57" cy={cy + 18} r="1.05" />
          <circle cx="40" cy={cy + 26} r="1.2" />
          <circle cx="23" cy={cy + 18} r="1.05" />
          <circle cx="15" cy={cy} r="1.2" />
          <circle cx="23" cy={cy - 18} r="1.05" />
        </g>
      </g>
    </svg>
  );
}
