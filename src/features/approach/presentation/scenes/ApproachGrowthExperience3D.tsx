'use client';

import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  BRAND_COLORS,
  createBrushedMetalRoughnessMap,
  createStudioEnvironment,
  disposeObject3D,
} from '@/shared/lib/three/nexusGeometry';
import { useQualityProfile } from '@/shared/hooks/useQualityProfile';
import { APPROACH_STAGES } from '@/features/approach/presentation/stages';

export interface ApproachGrowthExperience3DProps {
  /** Scroll progress [0..1] mutated directly by GSAP ScrollTrigger scrub (zero React re-renders per frame). */
  progressRef: MutableRefObject<number>;
  /** Currently focused stage [0..3] from external header rail hover/click (or null for pure scroll control). */
  hoveredStepRef: MutableRefObject<number | null>;
  /** When true (tablet / reduced-motion), renders simplified non-pinned showcase mode. */
  simplified: boolean;
  /** When true (mobile <= 800px), renders pure full-section edge-to-edge 3D background without framed card chrome. */
  mobileBackground?: boolean;
  /** Optional callback for syncing lightweight active stage indicator without per-frame React churn. */
  onStageChange?: (stageIndex: number) => void;
  /** Optional callback when user clicks a stage marker inside the 3D frame. */
  onSelectStage?: (stageIndex: number) => void;
  /** Optional callback fired once the 3D canvas has mounted and sized so ScrollTrigger can refresh cleanly. */
  onSceneReady?: () => void;
}

// 9 sculpted architectural bars forming a compelling exponential progression silhouette
const BAR_HEIGHTS = [0.24, 0.38, 0.54, 0.78, 1.0, 1.3, 1.66, 2.06, 2.54];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(edge1 - edge0, 1e-5), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(x: number): number {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Generates crisp 3D-space numeric beacon badge textures (01–04) anchored directly above
 * each glowing milestone node on the 3D trajectory curve.
 */
function createBeaconBadgeTexture(
  text: string,
  active: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '800 44px "Manrope", "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = active ? 'rgba(250, 48, 2, 0.85)' : 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = active ? 18 : 14;
    ctx.fillStyle = active ? '#FA3002' : '#E3E3E3';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Custom GLSL shader for the scroll-driven 3D trajectory curve.
 * Pulse position and luminance are driven purely by scroll progress uProgress.
 */
function createScrollCurveMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 0 },
      uPulseCenter: { value: 0 },
      uPulseBoost: { value: 0 },
      uColor: { value: new THREE.Color(BRAND_COLORS.orange) },
      uHotColor: { value: new THREE.Color(0xff9b6a) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uPulseCenter;
      uniform float uPulseBoost;
      uniform vec3 uColor;
      uniform vec3 uHotColor;
      varying vec2 vUv;

      void main() {
        float head = smoothstep(uProgress + 0.015, uProgress - 0.06, vUv.x);
        float tipGlow = smoothstep(0.08, 0.0, abs(vUv.x - uProgress)) * step(0.02, uProgress);
        float pulse = smoothstep(0.14, 0.0, abs(vUv.x - uPulseCenter)) * uPulseBoost;
        float baseGlow = 0.72 + 0.45 * vUv.x;

        vec3 col = mix(uColor, uHotColor, clamp(tipGlow * 0.9 + pulse * 0.75, 0.0, 1.0));
        float intensity = (baseGlow + tipGlow * 1.45 + pulse * 1.65) * head;

        if (intensity < 0.01) discard;
        gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Translucent gradient area curtain beneath the 3D trajectory curve, revealed smoothly with scroll.
 */
function createScrollCurtainMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uReveal: { value: 0 },
      uOpacity: { value: 0.34 },
      uColor: { value: new THREE.Color(BRAND_COLORS.orange) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uReveal;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        float vertical = pow(clamp(vUv.y, 0.0, 1.0), 1.85);
        float reveal = smoothstep(uReveal + 0.01, uReveal - 0.09, vUv.x);
        float edge = smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.95, vUv.x);
        float alpha = vertical * uOpacity * reveal * edge;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor * (0.68 + vertical * 0.75), alpha);
      }
    `,
  });
}

/**
 * Scroll-reactive 3D architectural floor grid shader.
 */
function createScrollGridMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uProgress: { value: 0 },
      uOpacity: { value: 0.7 },
      uAccent: { value: new THREE.Color(BRAND_COLORS.orange) },
      uLine: { value: new THREE.Color(BRAND_COLORS.offwhite) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uOpacity;
      uniform vec3 uAccent;
      uniform vec3 uLine;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float dist = length(p);
        float fade = smoothstep(0.96, 0.14, dist);

        vec2 gCoord = p * 14.0;
        vec2 grid = abs(fract(gCoord - 0.5) - 0.5) / fwidth(gCoord);
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);

        float waveR = fract(uProgress * 2.2);
        float wave = smoothstep(0.06, 0.0, abs(dist - waveR)) * (1.0 - waveR);

        float ring = smoothstep(0.018, 0.0, abs(fract(dist * 3.5) - 0.5)) * smoothstep(0.88, 0.18, dist);

        vec3 col = uLine * (line * 0.14 + ring * 0.14) + uAccent * (wave * 0.6 + smoothstep(0.42, 0.0, dist) * (0.08 + uProgress * 0.14));
        float alpha = clamp((line * 0.16 + ring * 0.16 + wave * 0.42) * fade * uOpacity, 0.0, 0.78);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function buildCurtainGeometry(
  curve: THREE.CatmullRomCurve3,
  baseY: number,
  segments = 80,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const pt = curve.getPointAt(u);
    positions.push(pt.x, baseY, pt.z);
    uvs.push(u, 0);
    positions.push(pt.x, pt.y, pt.z);
    uvs.push(u, 1);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Deterministic seeded PRNG for reproducible volumetric constellations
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

// Keyframed camera choreography tailored for the full-width expanded OUR APPROACH 3D stage
const CAM_WAYPOINTS: Array<{
  p: number;
  pos: [number, number, number];
  target: [number, number, number];
}> = [
  { p: 0.0, pos: [-1.45, 1.48, 8.8], target: [-0.85, 0.34, 0.0] }, // 01 Discover: foundation entry
  { p: 0.22, pos: [-1.25, 1.88, 7.2], target: [-0.55, 0.52, 0.0] }, // 01->02 glide across early bars
  { p: 0.4, pos: [-0.45, 2.08, 6.4], target: [-0.35, 0.72, 0.14] }, // 02 Define: mid-trajectory inflection
  { p: 0.64, pos: [1.42, 2.45, 6.25], target: [0.65, 1.08, 0.14] }, // 03 Create: accelerating build climb
  { p: 0.84, pos: [0.55, 2.58, 7.65], target: [0.22, 0.92, 0.0] }, // 04 Improve: volumetric convergence
  { p: 1.0, pos: [1.15, 2.24, 7.25], target: [0.05, 0.72, 0.0] }, // Signature full-system reveal
];

function sampleCameraWaypoints(p: number, outPos: THREE.Vector3, outTarget: THREE.Vector3): void {
  const clamped = THREE.MathUtils.clamp(p, 0, 1);
  let i = 0;
  while (i < CAM_WAYPOINTS.length - 2 && clamped > CAM_WAYPOINTS[i + 1].p) {
    i++;
  }
  const a = CAM_WAYPOINTS[i];
  const b = CAM_WAYPOINTS[i + 1];
  const localT = smoothstep(a.p, b.p, clamped);

  outPos.set(
    THREE.MathUtils.lerp(a.pos[0], b.pos[0], localT),
    THREE.MathUtils.lerp(a.pos[1], b.pos[1], localT),
    THREE.MathUtils.lerp(a.pos[2], b.pos[2], localT),
  );
  outTarget.set(
    THREE.MathUtils.lerp(a.target[0], b.target[0], localT),
    THREE.MathUtils.lerp(a.target[1], b.target[1], localT),
    THREE.MathUtils.lerp(a.target[2], b.target[2], localT),
  );
}

export default function ApproachGrowthExperience3D({
  progressRef,
  hoveredStepRef,
  simplified,
  mobileBackground = false,
  onStageChange,
  onSelectStage,
  onSceneReady,
}: ApproachGrowthExperience3DProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([null, null, null, null]);
  const svgLinesRef = useRef<Array<SVGLineElement | null>>([null, null, null, null]);
  const svgDotsRef = useRef<Array<SVGCircleElement | null>>([null, null, null, null]);
  const progressBarRef = useRef<HTMLSpanElement>(null);

  const [hoveredStage, setHoveredStage] = useState<number | null>(null);
  const [sceneReady, setSceneReady] = useState(false);

  const hoveredStageRef = useRef<number | null>(null);
  const onStageChangeRef = useRef(onStageChange);
  const onSceneReadyRef = useRef(onSceneReady);
  const profile = useQualityProfile();

  useEffect(() => {
    hoveredStageRef.current = hoveredStage;
  }, [hoveredStage]);

  useEffect(() => {
    onStageChangeRef.current = onStageChange;
  }, [onStageChange]);

  useEffect(() => {
    onSceneReadyRef.current = onSceneReady;
  }, [onSceneReady]);

  useEffect(() => {
    const host = canvasHostRef.current;
    const stage = stageRef.current;
    if (!host || !stage || !profile.webglSupported) return;

    const width = Math.max(host.clientWidth, 300);
    const height = Math.max(host.clientHeight, 300);
    const isLightGpu = simplified || mobileBackground;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040406);
    scene.fog = new THREE.FogExp2(0x040406, mobileBackground ? 0.03 : 0.036);

    const renderer = new THREE.WebGLRenderer({
      antialias: !profile.enableBloom || isLightGpu,
      powerPreference: 'default',
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(profile.dpr, isLightGpu ? 1.25 : 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = mobileBackground ? 1.16 : 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isLightGpu;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    host.appendChild(renderer.domElement);

    const envMap = createStudioEnvironment(renderer, 'dark');
    scene.environment = envMap;

    const computeFov = (w: number, h: number) => {
      if (mobileBackground && h > w) return 46;
      if (w < 540) return 45;
      if (w < 900) return 39;
      return 34;
    };

    const camera = new THREE.PerspectiveCamera(computeFov(width, height), width / height, 0.1, 70);
    const camPos = new THREE.Vector3();
    const camTarget = new THREE.Vector3();
    const staticFinal = (simplified && !mobileBackground) || profile.reducedMotion;
    sampleCameraWaypoints(staticFinal ? 1 : progressRef.current, camPos, camTarget);
    camera.position.copy(camPos);
    camera.lookAt(camTarget);

    // Post-processing: 2x MSAA HalfFloat composer + half-res bloom (cuts GPU fill-rate ~65% with identical visuals)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (profile.enableBloom && !isLightGpu) {
      const rt = new THREE.WebGLRenderTarget(width, height, {
        type: THREE.HalfFloatType,
        samples: 2,
      });
      composer = new EffectComposer(renderer, rt);
      composer.setPixelRatio(Math.min(profile.dpr, 1.5));
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          Math.max(1, Math.floor(width * 0.5)),
          Math.max(1, Math.floor(height * 0.5)),
        ),
        0.25,
        0.45,
        0.85,
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Dynamic Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xeef2ff, 0x160906, 0.45);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5ef, 1.45);
    keyLight.position.set(5.5, 8.5, 6.2);
    if (!isLightGpu) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(512, 512);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 24;
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc2d3f2, 1.2);
    rimLight.position.set(-6.5, 4.5, -5);
    scene.add(rimLight);

    const orangeAccentLight = new THREE.PointLight(BRAND_COLORS.orange, 6.5, 16, 2);
    orangeAccentLight.position.set(0, 1.2, 1.2);
    scene.add(orangeAccentLight);

    const brushedMap = createBrushedMetalRoughnessMap(256);

    // Architectural Materials (unchanged Nexus Lab material language)
    const deckMat = new THREE.MeshPhysicalMaterial({
      color: 0x09090d,
      metalness: 0.86,
      roughness: 0.28,
      roughnessMap: brushedMap,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.35,
    });

    const titaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0x454752,
      metalness: 0.94,
      roughness: 0.22,
      envMapIntensity: 1.4,
    });

    const barObsidianMat = new THREE.MeshPhysicalMaterial({
      color: 0x121217,
      metalness: 0.88,
      roughness: 0.24,
      roughnessMap: brushedMap,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.55,
    });

    const glassCapMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f4f6,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    });

    const orangeEmissiveMat = new THREE.MeshStandardMaterial({
      color: BRAND_COLORS.orange,
      emissive: new THREE.Color(BRAND_COLORS.orange),
      emissiveIntensity: 2.2,
      roughness: 0.18,
      metalness: 0.1,
    });

    const offwhiteEmissiveMat = new THREE.MeshStandardMaterial({
      color: BRAND_COLORS.offwhite,
      emissive: new THREE.Color(BRAND_COLORS.offwhite),
      emissiveIntensity: 0.85,
      roughness: 0.24,
      metalness: 0.4,
    });

    // Root Scene Group
    const root = new THREE.Group();
    root.position.set(0.0, -0.68, 0);
    scene.add(root);

    // 3D Architectural Grid Floor
    const gridMat = createScrollGridMaterial();
    const gridMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), gridMat);
    gridMesh.rotation.x = -Math.PI / 2;
    gridMesh.position.y = -0.26;
    root.add(gridMesh);

    // Suspended Brushed-Obsidian Analytics Deck
    const deckGroup = new THREE.Group();
    const deckW = 5.9;
    const deckD = 2.4;
    const deckH = 0.14;
    const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(deckW, deckH, deckD), deckMat);
    deckMesh.position.y = -deckH / 2;
    deckMesh.receiveShadow = !simplified;
    deckGroup.add(deckMesh);

    const deckEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(deckW + 0.015, deckH + 0.015, deckD + 0.015)),
      new THREE.LineBasicMaterial({ color: 0x5c5e66, transparent: true, opacity: 0.55 }),
    );
    deckEdges.position.y = -deckH / 2;
    deckGroup.add(deckEdges);

    // Smoked glass calibration backplane + horizontal reference rails
    const backGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(deckW - 0.16, 3.05),
      new THREE.MeshPhysicalMaterial({
        color: 0x14141a,
        transparent: true,
        opacity: 0.2,
        roughness: 0.1,
        metalness: 0.1,
        clearcoat: 1.0,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    backGlass.position.set(0, 1.52, -0.78);
    deckGroup.add(backGlass);

    for (let r = 0; r < 4; r++) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(deckW - 0.34, 0.007, 0.007),
        r === 3 ? orangeEmissiveMat : titaniumMat,
      );
      rail.position.set(0, 0.5 + r * 0.7, -0.76);
      deckGroup.add(rail);
    }
    root.add(deckGroup);

    // 9 Sculpted 3D Bars sweeping upward from Discover -> Define -> Create -> Improve
    const barSpacing = 0.6;
    const startX = -((BAR_HEIGHTS.length - 1) * barSpacing) / 2;
    const stageBarSet = new Set(APPROACH_STAGES.map((s) => s.barIndex));

    const barEntries: Array<{
      group: THREE.Group;
      body: THREE.Mesh;
      bodyMat: THREE.MeshPhysicalMaterial;
      cap: THREE.Mesh;
      capStrip: THREE.Mesh;
      dataNode: THREE.Mesh;
      targetH: number;
      isPeak: boolean;
      isStageBar: boolean;
    }> = [];
    const curvePts: THREE.Vector3[] = [];

    BAR_HEIGHTS.forEach((h, i) => {
      const x = startX + i * barSpacing;
      const g = new THREE.Group();
      g.position.set(x, 0, -0.18);

      const isPeak = i >= 6;
      const isStageBar = stageBarSet.has(i);
      const bodyMat = barObsidianMat.clone();
      if (isPeak) {
        bodyMat.color.setHex(0x1b100e);
        bodyMat.emissive.setHex(BRAND_COLORS.orange);
        bodyMat.emissiveIntensity = 0.2;
      }

      const bodyGeo = new THREE.BoxGeometry(0.32, 1, 0.36);
      bodyGeo.translate(0, 0.5, 0);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.castShadow = !simplified;
      body.receiveShadow = !simplified;
      g.add(body);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.38), glassCapMat);
      g.add(cap);

      const capStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.33, 0.018, 0.022),
        isPeak || isStageBar ? orangeEmissiveMat : offwhiteEmissiveMat,
      );
      g.add(capStrip);

      const dataNode = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.048, 0),
        isStageBar || isPeak ? orangeEmissiveMat : offwhiteEmissiveMat,
      );
      g.add(dataNode);

      root.add(g);
      barEntries.push({
        group: g,
        body,
        bodyMat,
        cap,
        capStrip,
        dataNode,
        targetH: h,
        isPeak,
        isStageBar,
      });

      curvePts.push(new THREE.Vector3(x, h + 0.2, 0.24));
    });

    // Sweeping 3D Trajectory Curve (progressive draw via drawRange + custom GLSL pulse shader)
    const growthCurve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.45);
    const tubeGeo = new THREE.TubeGeometry(growthCurve, 140, 0.036, 12, false);
    const totalTubeIndices = tubeGeo.index ? tubeGeo.index.count : 0;
    const tubeMat = createScrollCurveMaterial();
    const curveMesh = new THREE.Mesh(tubeGeo, tubeMat);
    root.add(curveMesh);

    const guidePts = curvePts.map((pt) => pt.clone().add(new THREE.Vector3(0, -0.055, -0.02)));
    const guideCurve = new THREE.CatmullRomCurve3(guidePts, false, 'catmullrom', 0.45);
    const guideGeo = new THREE.TubeGeometry(guideCurve, 100, 0.008, 6, false);
    const totalGuideIndices = guideGeo.index ? guideGeo.index.count : 0;
    const guideMesh = new THREE.Mesh(guideGeo, titaniumMat);
    root.add(guideMesh);

    // Translucent area-under-curve gradient curtain
    const curtainGeo = buildCurtainGeometry(growthCurve, 0.01, 80);
    const curtainMat = createScrollCurtainMaterial();
    const curtainMesh = new THREE.Mesh(curtainGeo, curtainMat);
    root.add(curtainMesh);

    // 4 Process Stage Milestone Beacons on the 3D Curve (Discover, Define, Create, Improve)
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const stageNodes: Array<{
      group: THREE.Group;
      halo: THREE.Mesh;
      coreMat: THREE.MeshStandardMaterial;
      worldAnchor: THREE.Object3D;
      curvePt: THREE.Vector3;
      badgeMat: THREE.SpriteMaterial;
      idleBadgeTex: THREE.CanvasTexture;
      activeBadgeTex: THREE.CanvasTexture;
      isActiveTex: boolean;
    }> = [];

    APPROACH_STAGES.forEach((stageSpec) => {
      const pt = curvePts[stageSpec.barIndex].clone();
      const g = new THREE.Group();
      g.position.copy(pt);

      const coreMat = orangeEmissiveMat.clone();
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.125, 0), coreMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 12, 48), titaniumMat);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.01, 10, 48), coreMat);
      halo.rotation.x = Math.PI / 2.2;

      const pinGeo = new THREE.CylinderGeometry(0.006, 0.006, pt.y, 6);
      pinGeo.translate(0, -pt.y / 2, 0);
      const pin = new THREE.Mesh(
        pinGeo,
        new THREE.MeshBasicMaterial({
          color: BRAND_COLORS.offwhite,
          transparent: true,
          opacity: 0.24,
        }),
      );

      // Crisp 3D numeric index badge floating just above each milestone beacon
      const idleBadgeTex = createBeaconBadgeTexture(stageSpec.number, false, maxAnisotropy);
      const activeBadgeTex = createBeaconBadgeTexture(stageSpec.number, true, maxAnisotropy);
      const badgeMat = new THREE.SpriteMaterial({
        map: idleBadgeTex,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
      });
      const badgeSprite = new THREE.Sprite(badgeMat);
      badgeSprite.position.set(0, 0.42, 0.06);
      badgeSprite.scale.set(0.46, 0.23, 1);
      badgeSprite.renderOrder = 8;

      const worldAnchor = new THREE.Object3D();
      worldAnchor.position.set(0, 0.14, 0);
      g.add(core, ring, halo, pin, badgeSprite, worldAnchor);
      root.add(g);

      stageNodes.push({
        group: g,
        halo,
        coreMat,
        worldAnchor,
        curvePt: pt,
        badgeMat,
        idleBadgeTex,
        activeBadgeTex,
        isActiveTex: false,
      });
    });

    // Instanced Curve Flow Particles travelling along the trajectory
    const flowCount = isLightGpu ? 34 : 60;
    const flowGeo = new THREE.OctahedronGeometry(0.028, 0);
    const flowMat = new THREE.MeshBasicMaterial({ color: 0xff7547 });
    const flowMesh = new THREE.InstancedMesh(flowGeo, flowMat, flowCount);
    root.add(flowMesh);

    // Instanced Volumetric Particle Constellation converging as stages progress to Improve
    const particleCount = isLightGpu ? 240 : profile.tier === 'high' ? 1100 : 600;
    const kwGeo = new THREE.OctahedronGeometry(0.015, 0);
    const kwMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
    });
    const constellationCloud = new THREE.InstancedMesh(kwGeo, kwMat, particleCount);

    const rand = mulberry32(8421);
    const particleSeeds = Array.from({ length: particleCount }, (_, i) => {
      const angle = rand() * Math.PI * 2;
      const spreadR = 4.8 + rand() * 5.4;
      const startXPos = Math.cos(angle) * spreadR;
      const startYPos = (rand() - 0.25) * 6.4;
      const startZPos = Math.sin(angle) * spreadR * 0.85;

      const u = rand();
      const curveSample = growthCurve.getPointAt(u);
      const targetX = curveSample.x + (rand() - 0.5) * 2.3;
      const targetY = Math.max(0.08, curveSample.y + (rand() - 0.42) * 1.45);
      const targetZ = curveSample.z + (rand() - 0.5) * 2.15;

      return {
        startX: startXPos,
        startY: startYPos,
        startZ: startZPos,
        targetX,
        targetY,
        targetZ,
        isIntroParticle: i < (simplified ? 42 : 100),
        scale: 0.45 + rand() * 1.15,
        phase: rand() * Math.PI * 2,
      };
    });

    const colorScratch = new THREE.Color();
    for (let i = 0; i < particleCount; i++) {
      const pick = i % 5 === 0 ? BRAND_COLORS.orange : i % 5 === 1 ? 0xff7043 : 0xdadce2;
      colorScratch.setHex(pick);
      constellationCloud.setColorAt(i, colorScratch);
    }
    if (constellationCloud.instanceColor) constellationCloud.instanceColor.needsUpdate = true;
    root.add(constellationCloud);

    // Cached card anchors relative to host (eliminates 5x getBoundingClientRect() forced reflows per frame at 60fps)
    let cachedStageRect = stage.getBoundingClientRect();
    let cachedCardAnchors: Array<{ cx: number; top: number; bottom: number; midY: number } | null> =
      [null, null, null, null];

    const measureCardAnchors = () => {
      cachedStageRect = stage.getBoundingClientRect();
      if (mobileBackground || simplified) return;
      const hostRect = host.getBoundingClientRect();
      cachedCardAnchors = APPROACH_STAGES.map((_, idx) => {
        const cardEl = cardRefs.current[idx];
        if (!cardEl) return null;
        const cRect = cardEl.getBoundingClientRect();
        const cTop = cRect.top - hostRect.top;
        return {
          cx: cRect.left - hostRect.left + cRect.width * 0.5,
          top: cTop,
          bottom: cTop + cRect.height,
          midY: cTop + cRect.height * 0.5,
        };
      });
    };

    // Subtle Pointer Hover Parallax
    const pointer = { x: 0, y: 0 };
    const smoothPointer = { x: 0, y: 0 };
    const onPointerEnter = () => {
      cachedStageRect = stage.getBoundingClientRect();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (cachedStageRect.width <= 0 || cachedStageRect.height <= 0) return;
      pointer.x = ((e.clientX - cachedStageRect.left) / cachedStageRect.width - 0.5) * 2;
      pointer.y = ((e.clientY - cachedStageRect.top) / cachedStageRect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    stage.addEventListener('pointerenter', onPointerEnter, { passive: true });
    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave, { passive: true });

    // ResizeObserver
    let hostW = width;
    let hostH = height;
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      hostW = Math.max(Math.round(entry.contentRect.width), 260);
      hostH = Math.max(Math.round(entry.contentRect.height), 260);
      camera.aspect = hostW / hostH;
      camera.fov = computeFov(hostW, hostH);
      camera.updateProjectionMatrix();
      renderer.setSize(hostW, hostH);
      composer?.setSize(hostW, hostH);
      bloomPass?.resolution.set(
        Math.max(1, Math.floor(hostW * 0.5)),
        Math.max(1, Math.floor(hostH * 0.5)),
      );
      measureCardAnchors();
    });
    resizeObserver.observe(host);
    measureCardAnchors();

    const timer = new THREE.Timer();
    timer.connect(document);

    const dummy = new THREE.Object3D();
    const scratchPt = new THREE.Vector3();
    const desiredCamPos = new THREE.Vector3();
    const desiredCamTarget = new THREE.Vector3();
    const currentCamTarget = camTarget.clone();
    const projVec = new THREE.Vector3();

    let smoothP = staticFinal ? 1 : progressRef.current;
    let lastShadowP = -1;
    let lastStageIdx = -1;
    let isVisible = false;

    const getStageIndex = (p: number) => {
      if (p < 0.27) return 0;
      if (p < 0.52) return 1;
      if (p < 0.76) return 2;
      return 3;
    };

    const updateDOMOverlays = (p: number) => {
      if (mobileBackground) return;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      const explicitHover = hoveredStageRef.current ?? hoveredStepRef.current;
      const finalReveal = smoothstep(0.86, 0.96, p);

      APPROACH_STAGES.forEach((stageSpec, idx) => {
        const cardEl = cardRefs.current[idx];
        const lineEl = svgLinesRef.current[idx];
        const dotEl = svgDotsRef.current[idx];

        const enterT = simplified
          ? 1
          : easeOutCubic(smoothstep(stageSpec.enterStart, stageSpec.enterEnd, p));
        const inStageWindow = p >= stageSpec.focusStart && p < stageSpec.focusEnd;
        const isPrimaryFocus =
          explicitHover === idx ||
          (explicitHover === null && (inStageWindow || finalReveal > 0.45));

        if (cardEl && !simplified) {
          const translateY = (1 - enterT) * 22;
          const scale = 0.9 + enterT * 0.1 + (isPrimaryFocus ? 0.02 : 0);
          cardEl.style.opacity = enterT.toFixed(3);
          cardEl.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
          cardEl.style.pointerEvents = enterT > 0.3 ? 'auto' : 'none';
          cardEl.dataset.active = isPrimaryFocus ? 'true' : 'false';
        } else if (cardEl && simplified) {
          cardEl.style.opacity = '1';
          cardEl.style.transform = 'none';
          cardEl.dataset.active = explicitHover === idx ? 'true' : 'false';
        }

        // Live 3D-to-2D SVG leader line connecting each glowing 3D beacon to its anchored stage card
        const anchor = cachedCardAnchors[idx];
        if (lineEl && dotEl && anchor && !simplified) {
          const node = stageNodes[idx];
          node.worldAnchor.getWorldPosition(projVec);
          projVec.project(camera);

          const sx = (projVec.x * 0.5 + 0.5) * hostW;
          const sy = (-projVec.y * 0.5 + 0.5) * hostH;

          const translateY = (1 - enterT) * 22;
          const cx = anchor.cx;
          const cy =
            sy > anchor.midY + translateY ? anchor.bottom + translateY : anchor.top + translateY;

          lineEl.setAttribute('x1', sx.toFixed(1));
          lineEl.setAttribute('y1', sy.toFixed(1));
          lineEl.setAttribute('x2', cx.toFixed(1));
          lineEl.setAttribute('y2', cy.toFixed(1));
          lineEl.style.opacity = (enterT * (isPrimaryFocus ? 0.92 : 0.42)).toFixed(3);

          dotEl.setAttribute('cx', sx.toFixed(1));
          dotEl.setAttribute('cy', sy.toFixed(1));
          dotEl.style.opacity = enterT.toFixed(3);
        }
      });
    };

    const animate = () => {
      if (!isVisible) return;

      timer.update();
      const delta = Math.min(timer.getDelta(), 0.05);
      const elapsed = profile.reducedMotion ? 0 : timer.getElapsed();

      const targetP = staticFinal ? 1 : THREE.MathUtils.clamp(progressRef.current, 0, 1);
      smoothP =
        profile.reducedMotion || staticFinal
          ? targetP
          : THREE.MathUtils.damp(smoothP, targetP, mobileBackground ? 7.5 : 9.5, delta);

      const p = smoothP;

      const stageIdx = getStageIndex(p);
      if (stageIdx !== lastStageIdx) {
        lastStageIdx = stageIdx;
        onStageChangeRef.current?.(stageIdx);
      }

      if (mobileBackground && stage) {
        stage.dataset.progress = p.toFixed(3);
        stage.dataset.stage = APPROACH_STAGES[stageIdx]?.id ?? 'discover';
      }

      smoothPointer.x = THREE.MathUtils.damp(smoothPointer.x, pointer.x, 4.5, delta);
      smoothPointer.y = THREE.MathUtils.damp(smoothPointer.y, pointer.y, 4.5, delta);

      sampleCameraWaypoints(p, desiredCamPos, desiredCamTarget);

      // Portrait mobile framing: pull camera gently back so all 9 bars, curve & 4 beacons stay visible
      if (mobileBackground) {
        const aspect = hostW / Math.max(hostH, 1);
        const portraitZBoost =
          aspect < 0.9 ? THREE.MathUtils.clamp((0.92 - aspect) * 9.8, 1.2, 4.6) : 0.6;
        desiredCamPos.z += portraitZBoost;
        desiredCamPos.y += 0.28 + Math.sin(elapsed * 0.55) * 0.08;
        desiredCamPos.x += Math.cos(elapsed * 0.38) * 0.14;
        desiredCamTarget.y += 0.16;
      }

      const activeFocusStage = hoveredStageRef.current ?? hoveredStepRef.current;
      if (activeFocusStage !== null && stageNodes[activeFocusStage]) {
        const focusPt = stageNodes[activeFocusStage].curvePt;
        desiredCamTarget.lerp(focusPt, mobileBackground ? 0.42 : 0.34);
        desiredCamPos.z -= mobileBackground ? 0.55 : 0.35;
      }

      desiredCamPos.x += smoothPointer.x * 0.42;
      desiredCamPos.y -= smoothPointer.y * 0.22;

      if (profile.reducedMotion) {
        camera.position.copy(desiredCamPos);
        currentCamTarget.copy(desiredCamTarget);
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 6.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 6.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 6.5, delta);
        currentCamTarget.x = THREE.MathUtils.damp(
          currentCamTarget.x,
          desiredCamTarget.x,
          6.5,
          delta,
        );
        currentCamTarget.y = THREE.MathUtils.damp(
          currentCamTarget.y,
          desiredCamTarget.y,
          6.5,
          delta,
        );
        currentCamTarget.z = THREE.MathUtils.damp(
          currentCamTarget.z,
          desiredCamTarget.z,
          6.5,
          delta,
        );
      }
      camera.lookAt(currentCamTarget);

      const expandScale = 0.95 + smoothstep(0.68, 0.9, p) * 0.08;
      root.scale.setScalar(expandScale);
      root.rotation.y =
        -0.2 +
        (p - 0.5) * 0.26 +
        smoothPointer.x * 0.08 +
        (mobileBackground ? Math.sin(elapsed * 0.32) * 0.06 : 0);

      // Floor grid & suspended analytics deck
      gridMat.uniforms.uProgress.value = Math.max(
        0.06,
        p + (mobileBackground ? (elapsed * 0.04) % 1 : 0),
      );
      gridMat.uniforms.uOpacity.value = 0.54 + smoothstep(0.0, 0.14, p) * 0.32;

      const deckReveal = 0.3 + easeOutCubic(smoothstep(0.02, 0.2, p)) * 0.7;
      deckGroup.scale.set(
        0.82 + deckReveal * 0.18,
        Math.max(0.12, deckReveal),
        0.82 + deckReveal * 0.18,
      );

      // Studio lighting crescendo
      keyLight.intensity = 1.4 + smoothstep(0.12, 0.45, p) * 1.0 + smoothstep(0.84, 1.0, p) * 0.25;
      rimLight.intensity = 1.1 + smoothstep(0.18, 0.7, p) * 0.72;
      hemiLight.intensity = 0.46 + smoothstep(0.15, 0.85, p) * 0.34;

      const curveDraw =
        (mobileBackground ? 0.2 : 0.14) +
        smoothstep(0.0, 0.84, p) * (mobileBackground ? 0.8 : 0.86);
      growthCurve.getPointAt(THREE.MathUtils.clamp(curveDraw, 0.01, 0.99), scratchPt);
      orangeAccentLight.position.set(scratchPt.x, scratchPt.y + 0.55, scratchPt.z + 0.85);
      orangeAccentLight.intensity = 6.8 + curveDraw * 9.5 + (activeFocusStage !== null ? 3.2 : 0);

      // 9 3D Architectural Bars rising progressively from Discover -> Improve
      barEntries.forEach((bar, i) => {
        const barStart = i * 0.072;
        const barEnd = barStart + 0.16;
        const tRise =
          i <= 1
            ? Math.max(0.45, easeOutCubic(smoothstep(barStart, barEnd, p)))
            : easeOutCubic(smoothstep(barStart, barEnd, p));

        const stageBoost = APPROACH_STAGES.reduce((acc, st, sIdx) => {
          if (st.barIndex !== i) return acc;
          const focused =
            activeFocusStage === sIdx ||
            (activeFocusStage === null && p >= st.focusStart && p < st.focusEnd);
          return Math.max(acc, focused ? 1 : 0);
        }, 0);

        const subtlePulse = mobileBackground
          ? Math.sin(elapsed * 1.6 + i * 0.55) * 0.025 * tRise
          : 0;
        const h = Math.max(0.001, bar.targetH * tRise + stageBoost * 0.14 + subtlePulse);
        bar.group.visible = tRise > 0.008;
        bar.body.scale.y = h;
        bar.cap.position.y = h + 0.045;
        bar.capStrip.position.set(0, h + 0.015, 0.185);
        bar.dataNode.position.set(0, h + 0.22, 0.12);
        bar.dataNode.scale.setScalar(tRise * (0.85 + stageBoost * 0.45));
        bar.dataNode.rotation.y = p * Math.PI * 3 + elapsed * 0.6 + i;

        if (bar.isPeak || bar.isStageBar) {
          bar.bodyMat.emissive.setHex(BRAND_COLORS.orange);
          bar.bodyMat.emissiveIntensity = (bar.isPeak ? 0.18 * tRise : 0.05) + stageBoost * 0.42;
        }
      });

      // Progressive Growth Curve Draw
      const visibleTubeCount = Math.floor((totalTubeIndices / 3) * curveDraw) * 3;
      tubeGeo.setDrawRange(0, visibleTubeCount);
      const visibleGuideCount = Math.floor((totalGuideIndices / 3) * curveDraw) * 3;
      guideGeo.setDrawRange(0, visibleGuideCount);

      const pulseWindow = smoothstep(0.18, 0.32, p) * (1 - smoothstep(0.82, 0.94, p));
      tubeMat.uniforms.uProgress.value = curveDraw;
      tubeMat.uniforms.uPulseCenter.value = mobileBackground
        ? (p * 0.7 + elapsed * 0.22) % 1
        : THREE.MathUtils.clamp(p * 1.12, 0, 1);
      tubeMat.uniforms.uPulseBoost.value =
        0.45 + pulseWindow * 1.3 + (activeFocusStage !== null ? 0.7 : 0);

      curtainMat.uniforms.uReveal.value = smoothstep(0.06, 0.85, p);
      curtainMat.uniforms.uOpacity.value = 0.18 + smoothstep(0.2, 0.88, p) * 0.24;

      // 4 Stage Beacons (Discover, Define, Create, Improve)
      stageNodes.forEach((node, idx) => {
        const st = APPROACH_STAGES[idx];
        const appear =
          idx === 0
            ? Math.max(0.75, easeOutCubic(smoothstep(st.enterStart, st.enterEnd, p)))
            : easeOutCubic(smoothstep(st.enterStart - 0.03, st.enterEnd, p));
        const isFocused =
          activeFocusStage === idx ||
          (activeFocusStage === null && p >= st.focusStart && p < st.focusEnd);

        node.group.visible = appear > 0.01;
        node.group.scale.setScalar(Math.max(0.001, appear * (isFocused ? 1.36 : 1.0)));
        node.group.rotation.y = p * Math.PI * 4.5 + elapsed * 0.8 + idx * 1.2;
        node.halo.rotation.z = -p * Math.PI * 5.5 - elapsed * 1.1;
        node.coreMat.emissiveIntensity = 1.85 + (isFocused ? 1.8 : 0.35);

        if (node.isActiveTex !== isFocused) {
          node.isActiveTex = isFocused;
          node.badgeMat.map = isFocused ? node.activeBadgeTex : node.idleBadgeTex;
          node.badgeMat.needsUpdate = true;
        }
      });

      // Flowing Energy Particles along the trajectory curve (scroll + gentle live flow)
      const flowPresence = mobileBackground
        ? Math.max(0.55, smoothstep(0.1, 0.4, p))
        : smoothstep(0.3, 0.5, p);
      flowMesh.visible = flowPresence > 0.01;
      if (flowMesh.visible) {
        for (let i = 0; i < flowCount; i++) {
          const u = (i / flowCount + p * 2.4 + (mobileBackground ? elapsed * 0.16 : 0)) % 1;
          if (u > curveDraw) {
            dummy.scale.setScalar(0.0001);
          } else {
            growthCurve.getPointAt(u, scratchPt);
            const swirl = u * Math.PI * 10 + i * 0.7 + p * 8 + elapsed * 1.2;
            dummy.position.set(
              scratchPt.x + Math.cos(swirl) * 0.08,
              scratchPt.y + Math.sin(swirl) * 0.08,
              scratchPt.z + Math.cos(swirl * 0.7) * 0.08,
            );
            dummy.rotation.set(swirl, swirl * 0.5, 0);
            dummy.scale.setScalar(flowPresence * (0.65 + Math.sin(u * Math.PI) * 0.65));
          }
          dummy.updateMatrix();
          flowMesh.setMatrixAt(i, dummy.matrix);
        }
        flowMesh.instanceMatrix.needsUpdate = true;
      }

      // Ambient particles + volumetric convergence in Create -> Improve
      const introPresence = 0.65 + smoothstep(0.0, 0.12, p) * 0.35;
      const convergeT = easeOutCubic(smoothstep(0.66, 0.86, p));
      const cloudAppear = smoothstep(0.58, 0.76, p);

      for (let i = 0; i < particleCount; i++) {
        const s = particleSeeds[i];
        if (s.isIntroParticle) {
          const driftX = Math.sin(p * 6 + elapsed * 0.55 + s.phase) * 0.25;
          const driftY = Math.cos(p * 5 + elapsed * 0.45 + s.phase) * 0.2;
          const x = THREE.MathUtils.lerp(s.startX * 0.55 + driftX, s.targetX, convergeT);
          const y = THREE.MathUtils.lerp(
            0.4 + Math.abs(s.startY) * 0.35 + driftY,
            s.targetY,
            convergeT,
          );
          const z = THREE.MathUtils.lerp(s.startZ * 0.55, s.targetZ, convergeT);
          dummy.position.set(x, y, z);
          dummy.rotation.set(p * 4 + elapsed * 0.4 + s.phase, p * 3, 0);
          dummy.scale.setScalar(s.scale * introPresence);
        } else if (cloudAppear > 0.01) {
          const x = THREE.MathUtils.lerp(s.startX, s.targetX, convergeT);
          const y = THREE.MathUtils.lerp(s.startY + 1.2, s.targetY, convergeT);
          const z = THREE.MathUtils.lerp(s.startZ, s.targetZ, convergeT);
          dummy.position.set(x, y, z);
          dummy.rotation.set(s.phase + p * 5 + elapsed * 0.35, s.phase * 0.5, 0);
          dummy.scale.setScalar(s.scale * cloudAppear * (0.65 + convergeT * 0.45));
        } else {
          dummy.scale.setScalar(0.0001);
        }
        dummy.updateMatrix();
        constellationCloud.setMatrixAt(i, dummy.matrix);
      }
      constellationCloud.instanceMatrix.needsUpdate = true;

      root.updateMatrixWorld(true);

      // Update shadow map only when bar heights/progress actually change
      if (renderer.shadowMap.enabled && Math.abs(p - lastShadowP) > 0.002) {
        lastShadowP = p;
        renderer.shadowMap.needsUpdate = true;
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      updateDOMOverlays(p);
    };

    const syncLoop = () => {
      if (isVisible && !document.hidden) {
        renderer.setAnimationLoop(animate);
      } else {
        renderer.setAnimationLoop(null);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) measureCardAnchors();
        syncLoop();
      },
      { threshold: 0.01 },
    );
    observer.observe(stage);
    document.addEventListener('visibilitychange', syncLoop);

    // Render 1 initial frame cleanly without burning GPU while off-screen
    isVisible = true;
    animate();
    isVisible = false;
    setSceneReady(true);
    onSceneReadyRef.current?.();

    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncLoop);
      resizeObserver.disconnect();
      stage.removeEventListener('pointerenter', onPointerEnter);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      composer?.dispose();
      envMap.dispose();
      brushedMap.dispose();
      stageNodes.forEach((n) => {
        n.idleBadgeTex.dispose();
        n.activeBadgeTex.dispose();
      });
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [
    profile.dpr,
    profile.enableBloom,
    profile.reducedMotion,
    profile.tier,
    profile.webglSupported,
    progressRef,
    hoveredStepRef,
    simplified,
    mobileBackground,
  ]);

  if (mobileBackground) {
    return (
      <div
        ref={stageRef}
        className={`approach-mobile-3d-host ${sceneReady ? 'approach-mobile-3d-host--ready' : ''}`}
        data-progress="0"
        data-stage="discover"
        aria-hidden="true"
      >
        {profile.webglSupported ? (
          <div ref={canvasHostRef} className="approach-growth-module__canvas" />
        ) : (
          <div className="approach-growth-module__fallback" />
        )}
      </div>
    );
  }

  return (
    <div
      ref={stageRef}
      className={`approach-growth-module approach-growth-module--expanded ${sceneReady ? 'approach-growth-module--ready' : ''}`}
      aria-label="Scroll-driven 3D Organic Growth Trajectory visualising Nexus Lab's four process stages: Discover, Define, Create, and Improve"
    >
      {profile.webglSupported ? (
        <div ref={canvasHostRef} className="approach-growth-module__canvas" aria-hidden="true" />
      ) : (
        <div className="approach-growth-module__fallback" aria-hidden="true" />
      )}

      {/* Dynamic 3D-to-2D SVG leader lines connecting glowing 3D trajectory beacons to each stage marker */}
      {!simplified && (
        <svg className="approach-growth-module__leaders" aria-hidden="true">
          {APPROACH_STAGES.map((stageSpec, idx) => (
            <g
              key={stageSpec.id}
              className={`growth-leader ${hoveredStage === idx ? 'growth-leader--active' : ''}`}
            >
              <line
                ref={(el) => {
                  svgLinesRef.current[idx] = el;
                }}
                x1="0"
                y1="0"
                x2="0"
                y2="0"
              />
              <circle
                ref={(el) => {
                  svgDotsRef.current[idx] = el;
                }}
                cx="0"
                cy="0"
                r={hoveredStage === idx ? 4.5 : 3.2}
              />
            </g>
          ))}
        </svg>
      )}

      <div className="approach-growth-module__viewport approach-growth-module__viewport--expanded">
        {/* Four Anchored Process Stage Markers driven by the 3D scroll trajectory */}
        <div className={`growth-stats-layer ${simplified ? 'growth-stats-layer--simplified' : ''}`}>
          {APPROACH_STAGES.map((stageSpec, idx) => (
            <button
              key={stageSpec.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              type="button"
              className={`growth-stat growth-stage ${stageSpec.slotClass} ${hoveredStage === idx ? 'growth-stat--active' : ''}`}
              aria-label={`Stage ${stageSpec.number}: ${stageSpec.title} — ${stageSpec.subtitle}`}
              onMouseEnter={() => setHoveredStage(idx)}
              onMouseLeave={() => setHoveredStage(null)}
              onFocus={() => setHoveredStage(idx)}
              onBlur={() => setHoveredStage(null)}
              onClick={() => {
                setHoveredStage(idx);
                onSelectStage?.(idx);
              }}
            >
              <span className="growth-stat__dot" aria-hidden="true" />
              <span className="growth-stat__content">
                <span className="growth-stage__index">STAGE {stageSpec.number}</span>
                <strong className="growth-stat__metric growth-stage__title">
                  {stageSpec.title}
                </strong>
                <span className="growth-stat__label">{stageSpec.subtitle}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Scroll progress scrub bar */}
      <div className="approach-growth-module__scrub-track" aria-hidden="true">
        <span ref={progressBarRef} className="approach-growth-module__scrub-fill" />
      </div>
    </div>
  );
}
