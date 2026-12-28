'use client';

import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  BRAND_COLORS,
  createBrushedMetalRoughnessMap,
  createStudioEnvironment,
  disposeObject3D,
} from '@/shared/lib/three/truvoGeometry';
import { createRenderBudget, warmUpShaders } from '@/shared/lib/three/renderBudget';
import { useQualityProfile } from '@/shared/hooks/useQualityProfile';
import { APPROACH_STAGES } from '@/features/approach/presentation/stages';

export interface ApproachSystemScene3DProps {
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

const MODULE_COUNT = 27;
const MODULE_SIZE = 0.4;
/** The module at the centre of the finished system. */
const CORE_INDEX = 13;
const SYSTEM_CENTER_Y = 1.02;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(edge1 - edge0, 1e-5), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOut(x: number): number {
  return x * x * (3 - 2 * x);
}

function easeOutCubic(x: number): number {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

/** Studio floor grid with a soft ring that travels outwards with scroll progress. */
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

// Deterministic seeded PRNG so the scattered layout is identical on every visit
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

const CAM_WAYPOINTS: Array<{
  p: number;
  pos: [number, number, number];
  target: [number, number, number];
}> = [
  { p: 0.0, pos: [-0.7, 1.7, 7.6], target: [0.0, 0.95, 0.0] }, // 01 Understand: scattered parts
  { p: 0.24, pos: [-0.3, 2.0, 7.3], target: [0.0, 0.9, 0.0] },
  { p: 0.42, pos: [0.0, 4.3, 5.7], target: [0.0, 0.3, 0.0] }, // 02 Plan: look down on the layout
  { p: 0.65, pos: [0.8, 2.6, 6.2], target: [0.0, 0.85, 0.0] }, // 03 Build: parts lift into place
  { p: 0.84, pos: [0.4, 1.9, 6.3], target: [0.0, 0.98, 0.0] }, // 04 Support: the system runs
  { p: 1.0, pos: [0.0, 1.8, 6.5], target: [0.0, 0.98, 0.0] },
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

/**
 * 27 loose modules tell the process story: scattered (Understand), laid out in three linked groups
 * (Plan), stacked group by group into one cube (Build), then running inside an orbit (Support).
 */
export default function ApproachSystemScene3D({
  progressRef,
  hoveredStepRef,
  simplified,
  mobileBackground = false,
  onStageChange,
  onSelectStage,
  onSceneReady,
}: ApproachSystemScene3DProps) {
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
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(profile.dpr, isLightGpu ? 1.25 : 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = mobileBackground ? 1.16 : 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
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

    // Post-processing: 2x MSAA HalfFloat composer + half-res bloom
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

    scene.add(new THREE.HemisphereLight(0xeef2ff, 0x160906, 0.7));

    const keyLight = new THREE.DirectionalLight(0xfff5ef, 2.1);
    keyLight.position.set(4.5, 7.5, 6.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc2d3f2, 1.5);
    rimLight.position.set(-6.5, 4.5, -5);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(BRAND_COLORS.orange, 4, 12, 2);
    scene.add(coreLight);

    const brushedMap = createBrushedMetalRoughnessMap(256);

    const root = new THREE.Group();
    root.position.y = -0.3;
    scene.add(root);

    const gridMat = createScrollGridMaterial();
    const gridMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), gridMat);
    gridMesh.rotation.x = -Math.PI / 2;
    gridMesh.position.y = -0.3;
    root.add(gridMesh);

    const graphiteMat = new THREE.MeshPhysicalMaterial({
      color: 0x34353d,
      metalness: 0.72,
      roughness: 0.34,
      roughnessMap: brushedMap,
      clearcoat: 0.6,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.5,
    });
    const lightMat = new THREE.MeshPhysicalMaterial({
      color: 0x8f9097,
      metalness: 0.25,
      roughness: 0.55,
      clearcoat: 0.25,
      envMapIntensity: 0.6,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: BRAND_COLORS.orange,
      emissive: new THREE.Color(BRAND_COLORS.orange),
      emissiveIntensity: 1.2,
      roughness: 0.3,
    });

    const portrait = mobileBackground && height > width;
    const moduleGeo = new RoundedBoxGeometry(MODULE_SIZE, MODULE_SIZE, MODULE_SIZE, 3, 0.045);
    const edgeGeo = new THREE.EdgesGeometry(
      new THREE.BoxGeometry(MODULE_SIZE + 0.012, MODULE_SIZE + 0.012, MODULE_SIZE + 0.012),
    );
    // One edge material per layer lets activity travel through the finished system.
    const edgeMats = [0, 1, 2].map(
      () =>
        new THREE.LineBasicMaterial({ color: BRAND_COLORS.orange, transparent: true, opacity: 0 }),
    );

    const rand = mulberry32(2719);
    const modules = Array.from({ length: MODULE_COUNT }, (_, i) => {
      const layer = Math.floor(i / 9);
      const col = (i % 3) - 1;
      const row = Math.floor((i % 9) / 3) - 1;

      // Each planned group of nine becomes one layer of the finished system.
      const along = (layer - 1) * 1.78 + col * 0.5;
      const across = row * 0.5;
      const plan = portrait
        ? new THREE.Vector3(across * 1.2, 0, along)
        : new THREE.Vector3(along, 0, across);

      // Even angular spread with jitter: scattered, but never clumped or hidden behind the cards.
      const angle = i * 2.39996 + rand() * 0.5;
      const radius = 0.5 + Math.sqrt((i + 0.5) / MODULE_COUNT) * 1.75;
      const scatter = new THREE.Vector3(
        Math.cos(angle) * radius * (portrait ? 0.62 : 1.12),
        SYSTEM_CENTER_Y + Math.sin(angle) * radius * (portrait ? 1.0 : 0.56),
        (rand() - 0.5) * 1.9,
      );

      const mesh = new THREE.Mesh(
        moduleGeo,
        i === CORE_INDEX ? coreMat : (i * 7) % 5 === 0 ? lightMat : graphiteMat,
      );
      mesh.add(new THREE.LineSegments(edgeGeo, edgeMats[layer]));
      root.add(mesh);

      return {
        mesh,
        scatter,
        plan,
        slot: new THREE.Vector3(col, layer - 1, row),
        tilt: new THREE.Euler(rand() * 3.4, rand() * 3.4, rand() * 3.4),
        phase: rand() * Math.PI * 2,
        buildStart: 0.45 + i * 0.0065,
      };
    });

    // Links between neighbouring modules, visible while the plan is on the floor.
    const linkPoints: THREE.Vector3[] = [];
    modules.forEach((from, i) => {
      if (i % 3 < 2) linkPoints.push(from.plan, modules[i + 1].plan);
      if (i % 9 < 6) linkPoints.push(from.plan, modules[i + 3].plan);
      if (i < 18 && i % 3 === 2) linkPoints.push(from.plan, modules[i + 7].plan);
    });
    const linkMat = new THREE.LineBasicMaterial({
      color: BRAND_COLORS.orange,
      transparent: true,
      opacity: 0,
    });
    const links = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(linkPoints),
      linkMat,
    );
    root.add(links);

    // Orbit that closes around the finished system and keeps circling it.
    const orbit = new THREE.Group();
    orbit.position.y = SYSTEM_CENTER_Y;
    orbit.rotation.set(0.22, 0, -0.14);
    const orbitRadius = 1.42;
    const orbitMat = new THREE.MeshBasicMaterial({ color: 0xff7547 });
    const orbitGeo = new THREE.TorusGeometry(orbitRadius, 0.012, 8, 160);
    const orbitIndexCount = orbitGeo.index?.count ?? 0;
    orbitGeo.rotateX(Math.PI / 2);
    orbit.add(new THREE.Mesh(orbitGeo, orbitMat));
    const satelliteGeo = new THREE.OctahedronGeometry(0.065, 0);
    const satellites = [0, 1, 2].map(() => {
      const satellite = new THREE.Mesh(satelliteGeo, orbitMat);
      orbit.add(satellite);
      return satellite;
    });
    const orbitAnchor = new THREE.Object3D();
    orbitAnchor.position.set(orbitRadius * 0.86, 0, orbitRadius * 0.51);
    orbit.add(orbitAnchor);
    root.add(orbit);

    // Leader lines end on parts that finish at the corner nearest to their card.
    const stageAnchors: THREE.Object3D[] = [
      modules[24].mesh,
      modules[26].mesh,
      modules[6].mesh,
      orbitAnchor,
    ];

    // Cached card anchors relative to host (avoids forced reflows on every frame)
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

    const desiredCamPos = new THREE.Vector3();
    const desiredCamTarget = new THREE.Vector3();
    const currentCamTarget = camTarget.clone();
    const projVec = new THREE.Vector3();
    const slotPos = new THREE.Vector3();
    const upAxis = new THREE.Vector3(0, 1, 0);

    let smoothP = staticFinal ? 1 : progressRef.current;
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

        // Live 3D-to-2D SVG leader line connecting each stage anchor to its anchored stage card
        const anchor = cachedCardAnchors[idx];
        if (lineEl && dotEl && anchor && !simplified) {
          stageAnchors[idx].getWorldPosition(projVec);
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

    let disposed = false;
    let shadersReady = false;
    const budget = createRenderBudget({
      basePixelRatio: renderer.getPixelRatio(),
      setPixelRatio: (pixelRatio) => {
        renderer.setPixelRatio(pixelRatio);
        composer?.setPixelRatio(pixelRatio);
      },
    });

    const drawFrame = () => {
      timer.update();
      const delta = Math.min(timer.getDelta(), 0.05);
      const elapsed = profile.reducedMotion ? 0 : timer.getElapsed();
      const activeFocusStage = hoveredStageRef.current ?? hoveredStepRef.current;

      // Without scroll scrubbing, the selected stage decides which moment of the story is shown.
      const targetP = staticFinal
        ? activeFocusStage === null
          ? 1
          : APPROACH_STAGES[activeFocusStage].targetProgress
        : THREE.MathUtils.clamp(progressRef.current, 0, 1);
      smoothP = profile.reducedMotion
        ? targetP
        : THREE.MathUtils.damp(smoothP, targetP, mobileBackground ? 7.5 : 9.5, delta);
      const p = smoothP;

      const stageIdx = getStageIndex(p);
      if (stageIdx !== lastStageIdx) {
        lastStageIdx = stageIdx;
        onStageChangeRef.current?.(stageIdx);
      }

      if (mobileBackground) {
        stage.dataset.progress = p.toFixed(3);
        stage.dataset.stage = APPROACH_STAGES[stageIdx].id;
      }

      smoothPointer.x = THREE.MathUtils.damp(smoothPointer.x, pointer.x, 4.5, delta);
      smoothPointer.y = THREE.MathUtils.damp(smoothPointer.y, pointer.y, 4.5, delta);

      sampleCameraWaypoints(p, desiredCamPos, desiredCamTarget);
      if (mobileBackground) {
        const aspect = hostW / Math.max(hostH, 1);
        desiredCamPos.z += aspect < 0.9 ? THREE.MathUtils.clamp((0.92 - aspect) * 7, 1, 3.4) : 0.6;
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

      const ordered = smoothstep(0.2, 0.4, p);
      const running = smoothstep(0.76, 0.9, p);
      const yaw = 0.62 + Math.sin(elapsed * 0.45) * 0.3 * running;
      // The parts open up slightly once the system runs, so the glowing core shows through.
      const pitch = MODULE_SIZE + 0.035 + running * (0.045 + Math.sin(elapsed * 1.4) * 0.012);

      modules.forEach((part) => {
        const built = easeInOut(smoothstep(part.buildStart, part.buildStart + 0.13, p));
        const loose = 1 - ordered;

        slotPos.copy(part.slot).multiplyScalar(pitch).applyAxisAngle(upAxis, yaw);
        slotPos.y += SYSTEM_CENTER_Y;

        part.mesh.position.lerpVectors(part.scatter, part.plan, ordered);
        part.mesh.position.y += Math.sin(elapsed * 0.7 + part.phase) * 0.07 * loose;
        part.mesh.position.lerp(slotPos, built);
        part.mesh.position.y += Math.sin(built * Math.PI) * 0.55;

        part.mesh.rotation.set(
          (part.tilt.x + elapsed * 0.12) * loose,
          (part.tilt.y + elapsed * 0.16) * loose + yaw * built,
          part.tilt.z * loose,
        );
      });

      edgeMats.forEach((mat, layer) => {
        const activity = 0.5 + 0.5 * Math.sin(elapsed * 2.2 - layer * 1.1);
        mat.opacity = 0.12 + ordered * 0.38 + running * activity * 0.5;
      });

      linkMat.opacity = smoothstep(0.32, 0.42, p) * (1 - smoothstep(0.46, 0.58, p)) * 0.9;
      links.visible = linkMat.opacity > 0.01;

      orbit.visible = running > 0.01;
      orbitGeo.setDrawRange(0, Math.floor((orbitIndexCount / 3) * running) * 3);
      satellites.forEach((satellite, i) => {
        const angle = elapsed * 0.6 + (i / satellites.length) * Math.PI * 2;
        satellite.position.set(Math.cos(angle) * orbitRadius, 0, Math.sin(angle) * orbitRadius);
        satellite.rotation.y = elapsed;
        satellite.scale.setScalar(Math.max(running, 0.001));
      });

      coreMat.emissiveIntensity = 1.2 + running * (1.6 + Math.sin(elapsed * 2.2) * 0.4);
      coreLight.position.copy(modules[CORE_INDEX].mesh.position);
      coreLight.position.y += root.position.y;
      coreLight.intensity = 4 + running * 10;

      gridMat.uniforms.uProgress.value = Math.max(0.06, p);
      gridMat.uniforms.uOpacity.value = 0.54 + smoothstep(0.0, 0.14, p) * 0.32;

      root.rotation.y = smoothPointer.x * 0.08;
      root.updateMatrixWorld(true);

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      updateDOMOverlays(p);
    };

    const animate = (now: number) => {
      if (budget.shouldRender(now)) drawFrame();
    };

    const syncLoop = () => {
      budget.resume();
      if (shadersReady && isVisible && !document.hidden) {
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

    // Draw one frame once the shaders are ready; the loop itself only runs while on screen
    void warmUpShaders(renderer, scene, camera, composer, bloomPass).then(() => {
      if (disposed) return;
      shadersReady = true;
      drawFrame();
      syncLoop();
      setSceneReady(true);
      onSceneReadyRef.current?.();
    });

    return () => {
      disposed = true;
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
        data-stage="understand"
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
      aria-label="Scroll-driven 3D scene of Truvo's four process stages: scattered parts are understood, planned, built into one system and supported"
    >
      {profile.webglSupported ? (
        <div ref={canvasHostRef} className="approach-growth-module__canvas" aria-hidden="true" />
      ) : (
        <div className="approach-growth-module__fallback" aria-hidden="true" />
      )}

      {/* Dynamic 3D-to-2D SVG leader lines connecting the 3D scene to each stage marker */}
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
        {/* Four Anchored Process Stage Markers driven by scroll */}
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
