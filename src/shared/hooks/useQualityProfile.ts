import { useMemo, useSyncExternalStore } from 'react';

export type QualityTier = 'high' | 'balanced' | 'low';

export interface QualityProfile {
  tier: QualityTier;
  dpr: number;
  enableBloom: boolean;
  particleCount: number;
  reducedMotion: boolean;
  isMobile: boolean;
  webglSupported: boolean;
}

let cachedWebGLSupport: boolean | null = null;

export function detectWebGLSupport(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
    cachedWebGLSupport = Boolean(gl);
  } catch {
    cachedWebGLSupport = false;
  }
  return cachedWebGLSupport;
}

export function getQualityProfile(): QualityProfile {
  if (typeof window === 'undefined') {
    return {
      tier: 'balanced',
      dpr: 1,
      enableBloom: false,
      particleCount: 90,
      reducedMotion: false,
      isMobile: false,
      webglSupported: false,
    };
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 820px)').matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
  const webglSupported = detectWebGLSupport();

  let tier: QualityTier = 'high';
  if (!webglSupported || (isMobile && (cores <= 4 || deviceMemory <= 4))) {
    tier = 'low';
  } else if (isMobile || coarsePointer || cores <= 4 || deviceMemory <= 4) {
    tier = 'balanced';
  }

  const rawDpr = window.devicePixelRatio || 1;
  // Cap WebGL DPR at 1.5 on high-tier displays to cut fragment fill-rate & VRAM ~44% with no visible loss
  const maxDpr = tier === 'high' ? 1.5 : tier === 'balanced' ? 1.25 : 1;

  return {
    tier,
    dpr: Math.min(rawDpr, maxDpr),
    enableBloom: tier === 'high' && !isMobile,
    particleCount: tier === 'high' ? 180 : isMobile ? 64 : tier === 'balanced' ? 96 : 48,
    reducedMotion,
    isMobile,
    webglSupported,
  };
}

// String snapshots stay referentially stable until a capability actually changes.
const serverSnapshot = JSON.stringify({
  tier: 'balanced',
  dpr: 1,
  enableBloom: false,
  particleCount: 90,
  reducedMotion: false,
  isMobile: false,
  webglSupported: false,
});
const getServerSnapshot = () => serverSnapshot;
const getSnapshot = () => JSON.stringify(getQualityProfile());
function subscribe(notify: () => void) {
  const queries = [
    '(prefers-reduced-motion: reduce)',
    '(max-width: 820px)',
    '(pointer: coarse)',
  ].map((query) => window.matchMedia(query));
  queries.forEach((query) => query.addEventListener('change', notify));
  window.addEventListener('resize', notify, { passive: true });
  return () => {
    queries.forEach((query) => query.removeEventListener('change', notify));
    window.removeEventListener('resize', notify);
  };
}
export function useQualityProfile(): QualityProfile {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => JSON.parse(snapshot) as QualityProfile, [snapshot]);
}
