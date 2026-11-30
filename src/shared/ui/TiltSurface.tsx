'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';

interface TiltSurfaceProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}

/**
 * Tactile 3D perspective tilt surface with pointer-tracked specular light sheen.
 * Automatically inert on coarse pointers or when prefers-reduced-motion is active.
 */
export function TiltSurface({ children, className = '', maxTilt = 6 }: TiltSurfaceProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || event.pointerType === 'touch') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * maxTilt * 2;
    const rotX = (0.5 - py) * maxTilt * 2;

    el.style.setProperty('--tilt-rx', `${rotX.toFixed(2)}deg`);
    el.style.setProperty('--tilt-ry', `${rotY.toFixed(2)}deg`);
    el.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--glare-opacity', '1');
  };

  const handlePointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--tilt-rx', '0deg');
    el.style.setProperty('--tilt-ry', '0deg');
    el.style.setProperty('--glare-opacity', '0');
  };

  return (
    <div
      ref={ref}
      className={`tilt-surface ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
      <span className="tilt-surface__glare" aria-hidden="true" />
    </div>
  );
}
