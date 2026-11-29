import { useSyncExternalStore } from 'react';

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

/**
 * Software rasterisers (CPU-emulated WebGL). The 3D scenes freeze the main thread for many
 * seconds on these, so they are treated like "no WebGL" and the static visuals are shown.
 */
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render/i;

type GLContext = WebGLRenderingContext | WebGL2RenderingContext;

function rendererName(gl: GLContext): string | null {
  try {
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    const name: unknown = debug
      ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
    return typeof name === 'string' ? name : null;
  } catch {
    return null;
  }
}

export function detectWebGLSupport(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    // Ask the browser to refuse contexts it knows would be slow (e.g. blocklisted GPUs).
    const attrs: WebGLContextAttributes = { failIfMajorPerformanceCaveat: true };
    const gl = (canvas.getContext('webgl2', attrs) ||
      canvas.getContext('webgl', attrs)) as GLContext | null;
    const renderer = gl ? rendererName(gl) : null;
    cachedWebGLSupport = Boolean(gl) && !(renderer && SOFTWARE_RENDERER.test(renderer));
  } catch {
    cachedWebGLSupport = false;
  }
  return cachedWebGLSupport;
}

export function getQualityProfile(): QualityProfile {
  if (typeof window === 'undefined') return SERVER_PROFILE;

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

/**
 * Profile used for server rendering and the hydration pass. It reports no WebGL, so the
 * HTML contains the static fallback visuals; the 3D scenes mount right after hydration.
 */
export const SERVER_PROFILE: QualityProfile = Object.freeze({
  tier: 'low',
  dpr: 1,
  enableBloom: false,
  particleCount: 48,
  reducedMotion: false,
  isMobile: false,
  webglSupported: false,
});

let snapshot: QualityProfile | null = null;

function getSnapshot(): QualityProfile {
  const next = getQualityProfile();
  // Keep the previous object when nothing changed, so consumers do not re-render on
  // every resize event (e.g. the mobile address bar showing/hiding). Audit A-12.
  if (!snapshot || !isSameProfile(snapshot, next)) snapshot = next;
  return snapshot;
}

function subscribe(onChange: () => void): () => void {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileQuery = window.matchMedia('(max-width: 820px)');
  motionQuery.addEventListener('change', onChange);
  mobileQuery.addEventListener('change', onChange);
  window.addEventListener('resize', onChange, { passive: true });
  return () => {
    motionQuery.removeEventListener('change', onChange);
    mobileQuery.removeEventListener('change', onChange);
    window.removeEventListener('resize', onChange);
  };
}

/** Device quality profile; server-safe and hydration-safe (see SERVER_PROFILE). */
export function useQualityProfile(): QualityProfile {
  return useSyncExternalStore(subscribe, getSnapshot, () => SERVER_PROFILE);
}
