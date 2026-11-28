import * as THREE from 'three';

export const BRAND_COLORS = {
  orange: 0xfa3002,
  orangeBright: 0xff5a2c,
  obsidian: 0x0a0a0d,
  graphite: 0x18181c,
  titanium: 0x32333a,
  offwhite: 0xe3e3e3,
  paper: 0xf1f0ec,
} as const;

// Exact outer and inner contours derived from /public/assets/brand/truvo-mark.svg (402x220)
const MARK_OUTER_POINTS: Array<[number, number]> = [
  [20, 97],
  [20, 123],
  [23, 136],
  [29, 150],
  [41, 168],
  [60, 185],
  [77, 194],
  [92, 199],
  [108, 201],
  [125, 200],
  [144, 195],
  [162, 186],
  [178, 175],
  [192, 168],
  [203, 165],
  [218, 165],
  [227, 167],
  [246, 176],
  [266, 189],
  [284, 197],
  [306, 201],
  [331, 198],
  [353, 189],
  [366, 180],
  [380, 166],
  [390, 151],
  [394, 142],
  [400, 119],
  [400, 102],
  [397, 87],
  [387, 64],
  [379, 53],
  [365, 39],
  [355, 32],
  [335, 23],
  [313, 19],
  [297, 20],
  [282, 24],
  [263, 33],
  [244, 46],
  [232, 52],
  [218, 56],
  [203, 56],
  [190, 52],
  [158, 32],
  [135, 22],
  [118, 19],
  [104, 19],
  [88, 22],
  [63, 33],
  [51, 42],
  [41, 52],
  [27, 74],
];

const MARK_INNER_POINTS: Array<[number, number]> = [
  [56, 108],
  [58, 96],
  [66, 80],
  [79, 67],
  [85, 63],
  [102, 57],
  [115, 56],
  [132, 60],
  [143, 65],
  [165, 79],
  [190, 90],
  [199, 92],
  [223, 92],
  [246, 85],
  [287, 61],
  [299, 57],
  [314, 56],
  [328, 59],
  [337, 63],
  [355, 79],
  [363, 94],
  [365, 103],
  [365, 118],
  [358, 137],
  [344, 153],
  [332, 160],
  [318, 164],
  [301, 164],
  [287, 160],
  [249, 137],
  [233, 131],
  [218, 128],
  [203, 128],
  [183, 133],
  [161, 144],
  [143, 156],
  [129, 162],
  [120, 164],
  [103, 164],
  [85, 158],
  [79, 154],
  [66, 141],
  [58, 125],
];

function toNormalizedVectors(points: Array<[number, number]>, scale: number): THREE.Vector2[] {
  const cx = 210;
  const cy = 110;
  return points.map(([x, y]) => new THREE.Vector2((x - cx) * scale, -(y - cy) * scale));
}

export function createInfinityMarkShape(scale = 0.0086): THREE.Shape {
  const outer = new THREE.SplineCurve(toNormalizedVectors(MARK_OUTER_POINTS, scale));
  const outerSampled = outer.getSpacedPoints(128);
  const shape = new THREE.Shape(outerSampled);

  const inner = new THREE.SplineCurve(toNormalizedVectors(MARK_INNER_POINTS, scale));
  const innerSampled = inner.getSpacedPoints(112);
  const hole = new THREE.Path(innerSampled);
  shape.holes.push(hole);

  return shape;
}

export function createInfinityMarkExtrudeGeometry(options?: {
  scale?: number;
  depth?: number;
  bevelThickness?: number;
  bevelSize?: number;
  bevelSegments?: number;
}): THREE.ExtrudeGeometry {
  const shape = createInfinityMarkShape(options?.scale ?? 0.0086);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: options?.depth ?? 0.24,
    bevelEnabled: true,
    bevelThickness: options?.bevelThickness ?? 0.045,
    bevelSize: options?.bevelSize ?? 0.032,
    bevelSegments: options?.bevelSegments ?? 5,
    curveSegments: 24,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an architectural softbox studio PMREM environment map so brushed
 * obsidian, titanium, glass, and vermilion surfaces catch crisp light cards.
 */
export function createStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  mode: 'dark' | 'vermilion' | 'paper' = 'dark',
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(
    mode === 'paper' ? 0xe4e3de : mode === 'vermilion' ? 0x260802 : 0x050507,
  );

  const addPanel = (
    color: number,
    intensity: number,
    pos: [number, number, number],
    size: [number, number],
    lookAt: [number, number, number] = [0, 0, 0],
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  if (mode === 'dark') {
    // Cool overhead architectural softbox
    addPanel(0xf4f6fa, 3.2, [0, 8, 2], [12, 5]);
    // Crisp side silver key strip
    addPanel(0xe8e6e2, 2.4, [8, 3, 5], [5, 10]);
    // Cool rim edge left
    addPanel(0xcfd8ea, 1.8, [-9, 2, -4], [6, 9]);
    // Signature TRUVO vermilion accent light blade
    addPanel(0xfa3002, 4.2, [4.5, -3.5, 4.5], [7, 2.2]);
    addPanel(0xfa3002, 2.4, [-6, -2.5, 3], [5, 2]);
    // Subtle dark floor bounce
    addPanel(0x1f2026, 1.0, [0, -7, 0], [16, 16]);
  } else if (mode === 'vermilion') {
    addPanel(0xffffff, 3.6, [0, 8, 4], [12, 6]);
    addPanel(0xffd2c2, 2.5, [7, 2, 5], [5, 8]);
    addPanel(0xfa3002, 4.0, [-7, -2, 3], [8, 6]);
    addPanel(0x181818, 1.2, [0, -7, 0], [14, 14]);
  } else {
    addPanel(0xffffff, 3.2, [0, 9, 3], [14, 7]);
    addPanel(0xfff5ee, 2.2, [8, 3, 4], [6, 9]);
    addPanel(0xdbe3ee, 1.8, [-8, 2, -3], [6, 8]);
    addPanel(0xfa3002, 2.4, [5, -3, 5], [5, 2]);
  }

  const rt = pmrem.fromScene(envScene, 0.035);
  // Clean up temporary environment scene meshes
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
  pmrem.dispose();

  return rt.texture;
}

/**
 * Deterministic seeded PRNG for procedural brushed-metal textures.
 */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createBrushedMetalRoughnessMap(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rand = mulberry32(4207);
    ctx.fillStyle = '#555555';
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y++) {
      const base = 70 + Math.floor(rand() * 44);
      ctx.fillStyle = `rgb(${base},${base},${base})`;
      ctx.fillRect(0, y, size, 1);
    }

    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const w = 16 + rand() * 80;
      const v = 50 + Math.floor(rand() * 90);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(x, y, w, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Custom GLSL shader for luminous travelling energy pulses along 3D conduits.
 */
export function createEnergyFilamentMaterial(options?: {
  color?: number;
  baseColor?: number;
  speed?: number;
  intensity?: number;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSpeed: { value: options?.speed ?? 0.72 },
      uIntensity: { value: options?.intensity ?? 1.0 },
      uColor: { value: new THREE.Color(options?.color ?? BRAND_COLORS.orange) },
      uBaseColor: { value: new THREE.Color(options?.baseColor ?? 0x552014) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      uniform float uIntensity;
      uniform vec3 uColor;
      uniform vec3 uBaseColor;
      varying vec2 vUv;

      void main() {
        float flowA = fract(vUv.x * 1.4 - uTime * uSpeed);
        float pulseA = smoothstep(0.0, 0.16, flowA) * smoothstep(0.45, 0.16, flowA);

        float flowB = fract(vUv.x * 1.4 - uTime * uSpeed + 0.5);
        float pulseB = smoothstep(0.0, 0.12, flowB) * smoothstep(0.35, 0.12, flowB) * 0.65;

        float edgeFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float energy = (0.24 + (pulseA + pulseB) * 1.65) * uIntensity * edgeFade;

        vec3 col = mix(uBaseColor, uColor * 1.6, clamp(pulseA + pulseB + 0.25, 0.0, 1.0));
        gl_FragColor = vec4(col * energy, clamp(energy * 0.92, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Radial architectural studio floor grid shader that fades smoothly into black.
 */
export function createStudioFloorMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color(BRAND_COLORS.orange) },
      uLineColor: { value: new THREE.Color(BRAND_COLORS.offwhite) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uAccent;
      uniform vec3 uLineColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float dist = length(p);
        float radialFade = smoothstep(0.95, 0.12, dist);

        // Fine architectural grid
        vec2 gridCoord = p * 12.0;
        vec2 grid = abs(fract(gridCoord - 0.5) - 0.5) / fwidth(gridCoord);
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);

        // Concentric radar rings
        float ringDist = abs(fract(dist * 4.0 - uTime * 0.04) - 0.5);
        float ring = smoothstep(0.025, 0.0, ringDist) * smoothstep(0.85, 0.15, dist);

        // Subtle sweeping accent pulse
        float pulseRadius = fract(uTime * 0.12);
        float pulse = smoothstep(0.08, 0.0, abs(dist - pulseRadius)) * (1.0 - pulseRadius);

        vec3 col = uLineColor * (line * 0.14 + ring * 0.16) + uAccent * (pulse * 0.55 + smoothstep(0.45, 0.0, dist) * 0.12);
        float alpha = clamp((line * 0.14 + ring * 0.16 + pulse * 0.48) * radialFade, 0.0, 0.72);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Line ||
      obj instanceof THREE.Points ||
      obj instanceof THREE.Sprite
    ) {
      if ('geometry' in obj && obj.geometry) {
        obj.geometry.dispose();
      }
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of materials) {
        if (!mat) continue;
        for (const value of Object.values(mat)) {
          if (value instanceof THREE.Texture) {
            value.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}
