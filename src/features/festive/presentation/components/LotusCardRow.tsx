'use client';

import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import styles from './Festive.module.css';

export interface LotusCardRowProps {
  hint: boolean;
  onPlay: () => void;
}

const LOTUS_COUNT = 9;
const LOTUS_SLOTS = Array.from({ length: LOTUS_COUNT }, (_, i) => i);

interface LotusNodes {
  blossom: SVGGElement | null;
  outerLeft: SVGPathElement | null;
  outerRight: SVGPathElement | null;
  midLeft: SVGPathElement | null;
  midRight: SVGPathElement | null;
  halo: SVGCircleElement | null;
}

/**
 * Row of 9 interactive Sri Lankan Vesak lotus flowers resting along the top edge of cards.
 * Sweeping across the row sends a spring-damped breeze through each blossom (tilting and
 * opening petals smoothly); clicking or tapping toggles individual lotuses between radiant
 * full bloom and folded bud with a golden pollen shimmer.
 */
export function LotusCardRow({ hint, onPlay }: LotusCardRowProps) {
  const uid = useId().replace(/:/g, '');
  const rowRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lotusRefs = useRef<LotusNodes[]>(
    Array.from({ length: LOTUS_COUNT }, () => ({
      blossom: null,
      outerLeft: null,
      outerRight: null,
      midLeft: null,
      midRight: null,
      halo: null,
    })),
  );

  const [bloomed, setBloomed] = useState<boolean[]>(() => Array(LOTUS_COUNT).fill(true));
  const [burstIndex, setBurstIndex] = useState<number | null>(null);
  const bloomedRef = useRef(bloomed);
  const onPlayRef = useRef(onPlay);

  useEffect(() => {
    bloomedRef.current = bloomed;
  }, [bloomed]);

  useEffect(() => {
    onPlayRef.current = onPlay;
  }, [onPlay]);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    // Per-lotus spring-damper state: horizontal sway tilt (deg) & bloom openness (0..1.25)
    const tilt = new Float32Array(LOTUS_COUNT);
    const tiltVel = new Float32Array(LOTUS_COUNT);
    const open = new Float32Array(LOTUS_COUNT).fill(1);
    const openVel = new Float32Array(LOTUS_COUNT);
    const phases = LOTUS_SLOTS.map((i) => i * 1.15 + 0.4);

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

      const clampedVx = Math.max(-2.0, Math.min(2.0, rawVx));
      const scale = event.pointerType === 'touch' ? 18 : 28;

      for (let i = 0; i < LOTUS_COUNT; i += 1) {
        const btn = btnRefs.current[i];
        if (!btn) continue;
        const rect = btn.getBoundingClientRect();
        if (rect.width === 0) continue;
        const cx = rect.left + rect.width * 0.5;
        const dist = Math.abs(event.clientX - cx);
        if (dist < 100) {
          const proximity = 1 - dist / 100;
          const weight = proximity * proximity;
          tiltVel[i] += clampedVx * scale * weight;
          openVel[i] += Math.abs(clampedVx) * 2.2 * weight;
          if (!interacted && dist < 44) {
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

      const breeze = Math.sin(elapsed * 0.65) * 2.1 + Math.sin(elapsed * 1.45) * 0.9;

      for (let i = 0; i < LOTUS_COUNT; i += 1) {
        const nodes = lotusRefs.current[i];
        if (!nodes) continue;

        const isOpen = bloomedRef.current[i] ?? true;
        const p = phases[i]!;

        // Hover proximity gently encourages nearby lotus to lean slightly and open fuller
        let hoverTilt = 0;
        let hoverLift = 0;
        if (hoverX !== null) {
          const btn = btnRefs.current[i];
          if (btn) {
            const rect = btn.getBoundingClientRect();
            if (rect.width > 0) {
              const dx = hoverX - (rect.left + rect.width * 0.5);
              const dist = Math.abs(dx);
              if (dist < 76) {
                const prox = 1 - dist / 76;
                hoverTilt = Math.sign(dx) * prox * 4.5;
                hoverLift = prox * 0.22;
              }
            }
          }
        }

        const targetTilt = breeze + Math.sin(elapsed * 1.2 + p) * 1.6 + hoverTilt;
        const tiltAccel = 36 * (targetTilt - tilt[i]!) - 6.8 * tiltVel[i]!;
        tiltVel[i] += tiltAccel * dt;
        tilt[i] = Math.max(-14, Math.min(14, tilt[i]! + tiltVel[i]! * dt));

        const baseOpen = isOpen ? 1.0 + hoverLift : 0.28 + hoverLift * 0.4;
        const breathe = Math.sin(elapsed * 1.6 + p) * 0.04;
        const targetOpen = baseOpen + breathe;
        const openAccel = 44 * (targetOpen - open[i]!) - 7.4 * openVel[i]!;
        openVel[i] += openAccel * dt;
        open[i] = Math.max(0.18, Math.min(1.3, open[i]! + openVel[i]! * dt));

        const spread = open[i]!;
        const outerDeg = (spread - 1) * 18;
        const midDeg = (spread - 1) * 12;

        if (nodes.blossom) {
          nodes.blossom.style.transform = `rotate(${tilt[i]!.toFixed(2)}deg)`;
        }
        if (nodes.outerLeft) {
          nodes.outerLeft.style.transform = `rotate(${(-outerDeg).toFixed(2)}deg)`;
        }
        if (nodes.outerRight) {
          nodes.outerRight.style.transform = `rotate(${outerDeg.toFixed(2)}deg)`;
        }
        if (nodes.midLeft) {
          nodes.midLeft.style.transform = `rotate(${(-midDeg).toFixed(2)}deg)`;
        }
        if (nodes.midRight) {
          nodes.midRight.style.transform = `rotate(${midDeg.toFixed(2)}deg)`;
        }
        if (nodes.halo) {
          const glowOpacity = isOpen
            ? 0.56 + 0.22 * Math.sin(elapsed * 2.1 + p) + hoverLift * 0.55
            : 0.14;
          nodes.halo.style.opacity = Math.min(0.95, glowOpacity).toFixed(3);
        }
      }
    };

    frameId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frameId);
      row.removeEventListener('pointermove', onPointerMove);
      row.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const toggleLotus = (index: number, event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setBloomed((prev) => prev.map((value, i) => (i === index ? !value : value)));
    setBurstIndex(index);
    onPlay();
    window.setTimeout(() => {
      setBurstIndex((current) => (current === index ? null : current));
    }, 520);
  };

  return (
    <div className={styles.lotusSurface}>
      {hint && <span className={styles.hint}>Sweep or tap the lotuses</span>}
      <div
        ref={rowRef}
        className={styles.lotusRow}
        role="group"
        aria-label="Interactive Vesak lotus flowers"
      >
        {LOTUS_SLOTS.map((index) => {
          const isOpen = bloomed[index] ?? true;
          const isBursting = burstIndex === index;
          const isPink = index % 2 === 1;
          const gradId = `lotus-${uid}-${index}`;
          const responsiveClass =
            index === 1 || index === 7
              ? styles.lotusBtnDesktopOnly
              : index === 4
                ? styles.lotusBtnTabletUp
                : '';

          return (
            <button
              key={index}
              ref={(el) => {
                btnRefs.current[index] = el;
              }}
              type="button"
              className={`${styles.lotusBtn} ${responsiveClass}`}
              aria-pressed={isOpen}
              aria-label={isOpen ? `Fold lotus ${index + 1}` : `Bloom lotus ${index + 1}`}
              onClick={(event) => toggleLotus(index, event)}
            >
              <svg className={styles.lotusSvg} viewBox="0 0 48 36" fill="none" aria-hidden="true">
                <defs>
                  <radialGradient id={`${gradId}-glow`} cx="50%" cy="55%" r="50%">
                    <stop offset="0%" stopColor="#FFF3C7" stopOpacity="0.72" />
                    <stop offset="55%" stopColor="#F8E4A0" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#F8E4A0" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id={`${gradId}-petal`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={isPink ? '#FFF4F7' : '#FFFDF8'} />
                    <stop offset="68%" stopColor={isPink ? '#F5C6D8' : '#FFF3C5'} />
                    <stop offset="100%" stopColor={isPink ? '#E986A7' : '#E6B653'} />
                  </linearGradient>
                </defs>

                {/* Soft golden aura behind bloomed lotus */}
                <circle
                  ref={(el) => {
                    lotusRefs.current[index]!.halo = el;
                  }}
                  cx="24"
                  cy="22"
                  r="17"
                  fill={`url(#${gradId}-glow)`}
                  opacity={isOpen ? 0.65 : 0.14}
                />

                {/* Stationary lotus leaf pad resting on the card top edge */}
                <ellipse cx="24" cy="31.5" rx="18.5" ry="3.1" fill="#5A7A3A" opacity="0.88" />
                <ellipse cx="24" cy="31.1" rx="15" ry="1.8" fill="#73924C" opacity="0.75" />

                {/* Swinging & blooming lotus flower anchored at pad center */}
                <g
                  ref={(el) => {
                    lotusRefs.current[index]!.blossom = el;
                  }}
                  style={{ transformOrigin: '24px 31px' }}
                >
                  {/* Outer left & right petals */}
                  <path
                    ref={(el) => {
                      lotusRefs.current[index]!.outerLeft = el;
                    }}
                    style={{ transformOrigin: '24px 30px' }}
                    d="M24 30C15 29 7.5 24 4.5 16.5C12.5 16.8 19.2 21.6 24 30Z"
                    fill={`url(#${gradId}-petal)`}
                    stroke="#E6B653"
                    strokeWidth="0.75"
                  />
                  <path
                    ref={(el) => {
                      lotusRefs.current[index]!.outerRight = el;
                    }}
                    style={{ transformOrigin: '24px 30px' }}
                    d="M24 30C33 29 40.5 24 43.5 16.5C35.5 16.8 28.8 21.6 24 30Z"
                    fill={`url(#${gradId}-petal)`}
                    stroke="#E6B653"
                    strokeWidth="0.75"
                  />

                  {/* Mid left & right petals */}
                  <path
                    ref={(el) => {
                      lotusRefs.current[index]!.midLeft = el;
                    }}
                    style={{ transformOrigin: '24px 30px' }}
                    d="M24 30C17.2 25.4 12.6 17.8 12.6 10.4C18.6 13.4 21.8 20.6 24 30Z"
                    fill={`url(#${gradId}-petal)`}
                    stroke="#E6B653"
                    strokeWidth="0.8"
                  />
                  <path
                    ref={(el) => {
                      lotusRefs.current[index]!.midRight = el;
                    }}
                    style={{ transformOrigin: '24px 30px' }}
                    d="M24 30C30.8 25.4 35.4 17.8 35.4 10.4C29.4 13.4 26.2 20.6 24 30Z"
                    fill={`url(#${gradId}-petal)`}
                    stroke="#E6B653"
                    strokeWidth="0.8"
                  />

                  {/* Center upright petal */}
                  <path
                    d="M24 6.5C20 14 19.6 22 24 30C28.4 22 28 14 24 6.5Z"
                    fill={isPink ? '#FFF7F9' : '#FFFDF8'}
                    stroke="#F8E4A0"
                    strokeWidth="0.85"
                  />

                  {/* Golden pollen heart */}
                  <circle cx="24" cy="27.2" r="2.2" fill="#FFD65A" opacity={isOpen ? 0.95 : 0.45} />
                  <circle cx="24" cy="27.2" r="1" fill="#FFFBE8" opacity={isOpen ? 0.95 : 0.4} />
                </g>

                {/* Golden pollen shimmer burst on tap/click */}
                {isBursting && (
                  <g className={styles.lotusBurst}>
                    <circle cx="14" cy="11" r="1.4" fill="#FFF3C7" />
                    <circle cx="34" cy="11" r="1.3" fill="#FFD65A" />
                    <circle cx="24" cy="4" r="1.5" fill="#FFFBE8" />
                    <circle cx="9" cy="19" r="1.1" fill="#F8E4A0" />
                    <circle cx="39" cy="19" r="1.1" fill="#F8E4A0" />
                  </g>
                )}
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}
