'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import styles from './Festive.module.css';

export interface DiyaCardRowProps {
  hint: boolean;
  onPlay: () => void;
}

const LAMP_COUNT = 9;
const LAMP_SLOTS = Array.from({ length: LAMP_COUNT }, (_, i) => i);

interface FlameNodes {
  outer: SVGPathElement | null;
  mid: SVGPathElement | null;
  core: SVGPathElement | null;
  glow: SVGCircleElement | null;
}

function buildFlameD(wx: number, wy: number, w: number, h: number, bendX: number): string {
  const tipX = wx + bendX;
  const tipY = wy - h;
  const midY = wy - h * 0.45;
  const cX = bendX * 0.46;
  return `M ${wx.toFixed(2)} ${wy.toFixed(2)} C ${(wx - w).toFixed(2)} ${(wy - h * 0.26).toFixed(2)}, ${(wx - w * 0.8 + cX).toFixed(2)} ${midY.toFixed(2)}, ${tipX.toFixed(2)} ${tipY.toFixed(2)} C ${(wx + w * 0.8 + cX).toFixed(2)} ${midY.toFixed(2)}, ${(wx + w).toFixed(2)} ${(wy - h * 0.26).toFixed(2)}, ${wx.toFixed(2)} ${wy.toFixed(2)} Z`;
}

export function DiyaCardRow({ hint, onPlay }: DiyaCardRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const flameRefs = useRef<FlameNodes[]>(
    Array.from({ length: LAMP_COUNT }, () => ({ outer: null, mid: null, core: null, glow: null })),
  );
  const [lit, setLit] = useState<boolean[]>(() => Array(LAMP_COUNT).fill(true));
  const [burstIndex, setBurstIndex] = useState<number | null>(null);
  const litRef = useRef(lit);
  const onPlayRef = useRef(onPlay);

  useEffect(() => {
    litRef.current = lit;
  }, [lit]);

  useEffect(() => {
    onPlayRef.current = onPlay;
  }, [onPlay]);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const bend = new Float32Array(LAMP_COUNT);
    const vel = new Float32Array(LAMP_COUNT);
    const stretch = new Float32Array(LAMP_COUNT);
    const stretchVel = new Float32Array(LAMP_COUNT);
    const phases = LAMP_SLOTS.map((i) => i * 1.37 + 0.5);
    const freqs = LAMP_SLOTS.map((i) => 4.4 + (i % 4) * 0.45);

    let lastPtrX: number | null = null;
    let lastPtrTime = 0;
    let hoverX: number | null = null;
    let interacted = false;

    const onPointerMove = (event: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(8, now - lastPtrTime);
      const rawVx = lastPtrX === null ? 0 : (event.clientX - lastPtrX) / dt;
      lastPtrX = event.clientX;
      lastPtrTime = now;
      hoverX = event.clientX;

      const clampedVx = Math.max(-2.2, Math.min(2.2, rawVx));
      const impulseScale = event.pointerType === 'touch' ? 28 : 42;

      for (let i = 0; i < LAMP_COUNT; i++) {
        if (!litRef.current[i]) continue;
        const btn = btnRefs.current[i];
        if (!btn) continue;
        const rect = btn.getBoundingClientRect();
        if (rect.width === 0) continue;
        const cx = rect.left + rect.width * 0.5;
        const dx = event.clientX - cx;
        const dist = Math.abs(dx);
        if (dist < 92) {
          const proximity = Math.exp(-((dist / 46) * (dist / 46)));
          // Aerodynamic wake: flames bend in the direction of the hand sweep
          vel[i] += clampedVx * proximity * impulseScale;
          stretchVel[i] += Math.abs(clampedVx) * proximity * 1.4;
          if (!interacted && Math.abs(clampedVx) > 0.08) {
            interacted = true;
            onPlayRef.current();
          }
        }
      }
    };

    const onPointerLeave = () => {
      lastPtrX = null;
      hoverX = null;
    };

    row.addEventListener('pointermove', onPointerMove, { passive: true });
    row.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let rafId = 0;
    let visible = true;
    let lastTime = performance.now();
    let elapsed = 0;

    // Damped spring constants for lifelike fire elasticity
    const STIFFNESS = 68;
    const DAMPING = 4.6;
    const MAX_BEND = 9.5;

    const step = (now: number) => {
      if (!visible || document.hidden) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(step);
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const sharedDraft =
        Math.sin(elapsed * 0.95) * 0.55 + Math.pow(Math.max(0, Math.sin(elapsed * 0.37)), 3) * 1.1;

      for (let i = 0; i < LAMP_COUNT; i++) {
        if (!litRef.current[i]) continue;
        const nodes = flameRefs.current[i];
        if (!nodes?.outer || !nodes.mid || !nodes.core) continue;

        const t = elapsed * freqs[i] + phases[i];
        const flickerX =
          sharedDraft +
          Math.sin(t) * 0.72 +
          Math.sin(t * 1.83 + 0.9) * 0.42 +
          Math.sin(t * 2.91 + 2.1) * 0.22;
        const flickerH = Math.sin(t * 1.41 + 0.4) * 0.055 + Math.sin(t * 2.57 + 1.5) * 0.03;

        // Gentle stationary warmth push when pointer hovers right beside a flame
        let hoverPush = 0;
        if (hoverX !== null) {
          const btn = btnRefs.current[i];
          if (btn) {
            const rect = btn.getBoundingClientRect();
            const dx = hoverX - (rect.left + rect.width * 0.5);
            if (Math.abs(dx) < 42) {
              hoverPush = -Math.sign(dx || 1) * (1 - Math.abs(dx) / 42) * 1.6;
            }
          }
        }

        // Spring-damped flame bend ODE
        const targetBend = flickerX + hoverPush;
        const accel = STIFFNESS * (targetBend - bend[i]) - DAMPING * vel[i];
        vel[i] += accel * dt;
        bend[i] += vel[i] * dt;
        if (bend[i] > MAX_BEND) {
          bend[i] = MAX_BEND;
          vel[i] *= -0.25;
        } else if (bend[i] < -MAX_BEND) {
          bend[i] = -MAX_BEND;
          vel[i] *= -0.25;
        }

        // Spring-damped vertical flame stretch
        const sAccel = 52 * (flickerH - stretch[i]) - 6.2 * stretchVel[i];
        stretchVel[i] += sAccel * dt;
        stretch[i] += stretchVel[i] * dt;

        const hScale = Math.max(0.84, Math.min(1.24, 1 + stretch[i]));
        const b = bend[i];

        nodes.outer.setAttribute('d', buildFlameD(22, 22, 5.2, 16.5 * hScale, b));
        nodes.mid.setAttribute('d', buildFlameD(22, 21.5, 3.3, 11.8 * hScale, b * 0.78));
        nodes.core.setAttribute('d', buildFlameD(22, 21, 1.7, 6.8 * hScale, b * 0.46));

        if (nodes.glow) {
          const energy = Math.min(1, Math.abs(b) * 0.04 + Math.abs(stretch[i]) * 1.4);
          nodes.glow.setAttribute('cx', (22 + b * 0.32).toFixed(2));
          nodes.glow.setAttribute('r', (12.5 + energy * 3.2).toFixed(2));
          nodes.glow.setAttribute('opacity', (0.22 + energy * 0.14).toFixed(3));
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

    if (observer) observer.observe(row);
    document.addEventListener('visibilitychange', syncLoop);
    syncLoop();

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', syncLoop);
      row.removeEventListener('pointermove', onPointerMove);
      row.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const toggleLamp = (index: number) => (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setLit((prev) => {
      const next = [...prev];
      const willLight = !next[index];
      next[index] = willLight;
      if (willLight) {
        setBurstIndex(index);
        window.setTimeout(() => {
          setBurstIndex((curr) => (curr === index ? null : curr));
        }, 520);
      }
      return next;
    });
    onPlay();
  };

  return (
    <div className={styles.diyaSurface}>
      {hint && <span className={styles.hint}>Sweep over the flames or tap a lamp</span>}
      <div
        ref={rowRef}
        className={styles.diyaRow}
        role="group"
        aria-label="Interactive Deepavali oil lamps"
      >
        {LAMP_SLOTS.map((index) => {
          const isLit = lit[index];
          const isBurst = burstIndex === index;
          const responsiveClass =
            index >= 7 ? styles.diyaBtnDesktopOnly : index === 6 ? styles.diyaBtnTabletUp : '';
          return (
            <button
              key={index}
              ref={(el) => {
                btnRefs.current[index] = el;
              }}
              type="button"
              className={`${styles.diyaBtn} ${responsiveClass}`}
              aria-pressed={isLit}
              aria-label={isLit ? `Dim oil lamp ${index + 1}` : `Light oil lamp ${index + 1}`}
              onClick={toggleLamp(index)}
            >
              <svg className={styles.diyaSvg} viewBox="0 0 44 38" aria-hidden="true">
                {isLit && (
                  <>
                    <circle
                      ref={(el) => {
                        flameRefs.current[index].glow = el;
                      }}
                      cx="22"
                      cy="14"
                      r="12.5"
                      fill="#ff9d3c"
                      opacity="0.22"
                    />
                    <path
                      ref={(el) => {
                        flameRefs.current[index].outer = el;
                      }}
                      d={buildFlameD(22, 22, 5.2, 16.5, 0)}
                      fill="#ff8700"
                    />
                    <path
                      ref={(el) => {
                        flameRefs.current[index].mid = el;
                      }}
                      d={buildFlameD(22, 21.5, 3.3, 11.8, 0)}
                      fill="#ffd43b"
                    />
                    <path
                      ref={(el) => {
                        flameRefs.current[index].core = el;
                      }}
                      d={buildFlameD(22, 21, 1.7, 6.8, 0)}
                      fill="#fffde8"
                    />
                  </>
                )}

                {!isLit && (
                  <path
                    className={styles.diyaSmoke}
                    d="M 22 21 Q 19.5 16 22 11.5 Q 24 8 21.5 5"
                    fill="none"
                    stroke="#d8d2cb"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                )}

                {isBurst && (
                  <g className={styles.diyaBurst}>
                    <line x1="22" y1="3" x2="22" y2="0.5" stroke="#fff4a3" strokeWidth="1.3" />
                    <line x1="14" y1="7" x2="11.5" y2="5" stroke="#ffd43b" strokeWidth="1.2" />
                    <line x1="30" y1="7" x2="32.5" y2="5" stroke="#ffd43b" strokeWidth="1.2" />
                    <line x1="12" y1="14" x2="9" y2="14" stroke="#ff9d3c" strokeWidth="1.1" />
                    <line x1="32" y1="14" x2="35" y2="14" stroke="#ff9d3c" strokeWidth="1.1" />
                  </g>
                )}

                {/* Wick */}
                <path
                  d="M 21 23 Q 22 20.8 23 23"
                  fill="none"
                  stroke="#4a1a06"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />

                {/* Stationary terracotta Agal Vilakku bowl */}
                <path d="M 7 25 C 9 33 15 36.5 22 36.5 C 29 36.5 35 33 37 25 Z" fill="#a94c19" />
                <path
                  d="M 11.5 27.5 Q 15 32 18.5 27.5 Q 22 32.5 25.5 27.5 Q 29 32 32.5 27.5"
                  fill="none"
                  stroke="#f2b14c"
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.85"
                />
                <ellipse
                  cx="22"
                  cy="25"
                  rx="15"
                  ry="3.1"
                  fill="#5a1f08"
                  stroke="#f2b14c"
                  strokeWidth="1.1"
                />
                <ellipse
                  cx="22"
                  cy="24.8"
                  rx="10.5"
                  ry="1.7"
                  fill={isLit ? '#ffd43b' : '#3a1204'}
                  opacity={isLit ? 0.55 : 0.8}
                />
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}
