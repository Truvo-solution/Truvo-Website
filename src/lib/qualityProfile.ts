import { useEffect, useState } from 'react';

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
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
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
      webglSupported: true,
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
  const maxDpr = tier === 'high' ? 2 : tier === 'balanced' ? 1.5 : 1;

  return {
    tier,
    dpr: Math.min(rawDpr, maxDpr),
    enableBloom: tier === 'high' && !isMobile,
    particleCount: tier === 'high' ? 180 : tier === 'balanced' ? 96 : 48,
    reducedMotion,
    isMobile,
    webglSupported,
  };
}

export function isSameProfile(a: QualityProfile, b: QualityProfile): boolean {
  return (Object.keys(a) as Array<keyof QualityProfile>).every((key) => a[key] === b[key]);
}

export function useQualityProfile(): QualityProfile {
  const [profile, setProfile] = useState<QualityProfile>(() => getQualityProfile());

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 820px)');
    // Keep the previous object when nothing changed, so consumers do not re-render on
    // every resize event (e.g. the mobile address bar showing/hiding).
    const update = () =>
      setProfile((current) => {
        const next = getQualityProfile();
        return isSameProfile(current, next) ? current : next;
      });

    motionQuery.addEventListener('change', update);
    mobileQuery.addEventListener('change', update);
    window.addEventListener('resize', update, { passive: true });
    return () => {
      motionQuery.removeEventListener('change', update);
      mobileQuery.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return profile;
}
