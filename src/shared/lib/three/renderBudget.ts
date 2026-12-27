import * as THREE from 'three';
import type { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import type { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/**
 * Compiles every shader a scene needs without blocking the page. Rendering first would make the
 * driver compile them one after another on the main thread and freeze scrolling and buttons.
 */
export async function warmUpShaders(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  composer: EffectComposer | null,
  bloomPass: UnrealBloomPass | null,
): Promise<void> {
  const pending: Array<Promise<unknown>> = [];

  // Programs depend on the output they draw to, so compile against the composer's own buffer.
  renderer.setRenderTarget(composer ? composer.readBuffer : null);
  pending.push(renderer.compileAsync(scene, camera));

  // The passes draw a plain quad without normals; a different layout would compile twice.
  const quad = new THREE.PlaneGeometry(2, 2).deleteAttribute('normal');
  if (bloomPass) {
    const passes = new THREE.Scene();
    for (const material of [
      bloomPass.materialHighPassFilter,
      ...bloomPass.separableBlurMaterials,
      bloomPass.compositeMaterial,
      bloomPass.blendMaterial,
    ]) {
      passes.add(new THREE.Mesh(quad, material));
    }
    pending.push(renderer.compileAsync(passes, camera));
  }
  renderer.setRenderTarget(null);

  await Promise.all(pending);
  quad.dispose();
}

const SAMPLE_FRAMES = 24;
const RESOLUTION_STEPS = [1, 0.85, 0.7];
const MIN_PIXEL_RATIO = 0.75;
// Average milliseconds per frame above which each saving is made
const SLOW = 24;
const VERY_SLOW = 34;
const STRUGGLING = 45;

export interface RenderBudget {
  /** Call on every animation frame. Returns false when this frame should not be drawn. */
  shouldRender: (now: number) => boolean;
  /** Forget timing across a pause, so the gap is not mistaken for a slow device. */
  resume: () => void;
}

/**
 * Watches real frame times and lowers the cost of a scene until the device keeps up:
 * first fewer pixels, then every second frame, and finally (when offered) a still image.
 */
export function createRenderBudget(options: {
  basePixelRatio: number;
  setPixelRatio: (pixelRatio: number) => void;
  onFreeze?: () => void;
}): RenderBudget {
  let last = 0;
  let frames = 0;
  let total = 0;
  let step = 0;
  let halfRate = false;
  let frozen = false;
  let odd = false;

  const lowerResolutionTo = (next: number) => {
    step = next;
    options.setPixelRatio(
      Math.min(
        options.basePixelRatio,
        Math.max(MIN_PIXEL_RATIO, options.basePixelRatio * RESOLUTION_STEPS[step]),
      ),
    );
  };

  const evaluate = (average: number) => {
    const last = RESOLUTION_STEPS.length - 1;
    if (average > STRUGGLING) {
      if (!halfRate) {
        // Do not make a struggling device wait through the gentler steps.
        if (step < last) lowerResolutionTo(last);
        halfRate = true;
      } else if (options.onFreeze) {
        frozen = true;
        options.onFreeze();
      }
    } else if (step < last && average > (step === 0 ? SLOW : VERY_SLOW)) {
      lowerResolutionTo(step + 1);
    }
  };

  return {
    shouldRender: (now) => {
      if (frozen) return false;
      const gap = now - last;
      last = now;
      // Long gaps are tab switches or page work, not the cost of this scene.
      if (gap > 0 && gap < 400) {
        total += gap;
        frames++;
        if (frames === SAMPLE_FRAMES) {
          const average = total / frames;
          total = 0;
          frames = 0;
          evaluate(average);
          if (frozen) return false;
          // A new resolution clears the canvas, so this frame is always drawn
          return true;
        }
      }
      odd = !odd;
      return !halfRate || odd;
    },
    resume: () => {
      last = 0;
      frames = 0;
      total = 0;
    },
  };
}
