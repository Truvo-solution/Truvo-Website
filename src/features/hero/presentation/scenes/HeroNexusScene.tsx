'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  BRAND_COLORS,
  createBrushedMetalRoughnessMap,
  createEnergyFilamentMaterial,
  createNexusExtrudeGeometry,
  createStudioEnvironment,
  createStudioFloorMaterial,
  disposeObject3D,
} from '@/shared/lib/three/nexusGeometry';
import { useQualityProfile } from '@/shared/hooks/useQualityProfile';

import { type CapabilityId, type DisciplineId } from '@/features/hero/domain/capabilities';
interface HeroNexusSceneProps {
  activeDiscipline: DisciplineId;
  onSelectDiscipline: (id: DisciplineId) => void;
}

interface CapabilityNodeSpec {
  id: CapabilityId;
  label: string;
  basePos: THREE.Vector3;
  labelOffset: THREE.Vector3;
  floatSpeed: number;
  floatAmp: number;
  floatPhase: number;
}

// Balanced pentagonal 3D spatial ecosystem surrounding the central Nexus infinity core.
// Coordinates are tuned with depth staggering so all five objects and 3D labels
// stay well-separated, non-overlapping, and legible from the hero camera perspective.
const CAPABILITY_SPECS: CapabilityNodeSpec[] = [
  {
    id: 'system',
    label: 'SYSTEM',
    basePos: new THREE.Vector3(0.0, 2.34, 0.34),
    labelOffset: new THREE.Vector3(0.0, 0.64, 0.18),
    floatSpeed: 0.95,
    floatAmp: 0.065,
    floatPhase: 0.0,
  },
  {
    id: 'strategy',
    label: 'STRATEGY',
    basePos: new THREE.Vector3(-2.18, 0.84, 0.54),
    labelOffset: new THREE.Vector3(0.0, -0.64, 0.18),
    floatSpeed: 1.08,
    floatAmp: 0.075,
    floatPhase: 1.3,
  },
  {
    id: 'creative',
    label: 'CREATIVE',
    basePos: new THREE.Vector3(2.26, 0.86, -0.44),
    labelOffset: new THREE.Vector3(0.0, -0.64, 0.18),
    floatSpeed: 1.22,
    floatAmp: 0.085,
    floatPhase: 2.5,
  },
  {
    id: 'performance',
    label: 'PERFORMANCE',
    basePos: new THREE.Vector3(-1.66, -1.86, -0.46),
    labelOffset: new THREE.Vector3(0.0, -0.6, 0.18),
    floatSpeed: 1.02,
    floatAmp: 0.07,
    floatPhase: 3.8,
  },
  {
    id: 'digital',
    label: 'DIGITAL',
    basePos: new THREE.Vector3(1.78, -1.84, 0.52),
    labelOffset: new THREE.Vector3(0.0, -0.6, 0.18),
    floatSpeed: 1.15,
    floatAmp: 0.072,
    floatPhase: 5.0,
  },
];

// Perimeter ecosystem connections forming a continuous 5-node constellation
const PERIMETER_LINKS: Array<[CapabilityId, CapabilityId]> = [
  ['system', 'creative'],
  ['creative', 'digital'],
  ['digital', 'performance'],
  ['performance', 'strategy'],
  ['strategy', 'system'],
];

// Camera vantages relative to the engine center
const VANTAGES: Record<
  DisciplineId,
  { cam: [number, number, number]; target: [number, number, number] }
> = {
  overview: { cam: [0.0, 0.32, 11.2], target: [0.0, 0.04, 0.0] },
  system: { cam: [0.15, 2.85, 6.2], target: [0.0, 1.55, 0.2] },
  strategy: { cam: [-3.55, 1.5, 6.1], target: [-1.45, 0.5, 0.3] },
  creative: { cam: [3.65, 1.55, 5.95], target: [1.5, 0.5, -0.25] },
  performance: { cam: [-2.85, -1.55, 6.2], target: [-1.05, -1.15, -0.25] },
  digital: { cam: [2.95, -1.5, 6.15], target: [1.15, -1.15, 0.3] },
};

interface BuiltCapabilityRig {
  group: THREE.Group;
  sculpture: THREE.Group;
  emissiveMat: THREE.MeshStandardMaterial;
  performanceBars?: THREE.Mesh[];
  performanceDots?: THREE.Mesh[];
  creativeOrbiters?: THREE.Group;
  digitalCluster?: THREE.Group;
  strategyBeacon?: THREE.Group;
  systemCore?: THREE.Mesh;
}

/**
 * Draws crisp, high-DPI camera-facing 3D typography textures directly onto an offscreen canvas.
 * Pure typographic treatment (no UI card containers or borders) using Manrope 800,
 * off-white #E3E3E3 primary lettering and selective Nexus Orange #FA3002 emphasis.
 */
function drawCapabilityLabelCanvas(
  canvas: HTMLCanvasElement,
  label: string,
  highlighted: boolean,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Subtle dark ambient halo behind glyphs (no visible rectangle) for contrast over bright rings
  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3;

  // Bold architectural display typography
  const fontSize = label.length > 9 ? 54 : 60;
  ctx.font = `800 ${fontSize}px "Manrope", "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif`;

  const letters = label.split('');
  const tracking = label.length > 9 ? 7.5 : 10.5;
  const widths = letters.map((ch) => ctx.measureText(ch).width);
  const totalWidth = widths.reduce((a, b) => a + b, 0) + tracking * (letters.length - 1);

  ctx.fillStyle = highlighted ? '#FA3002' : '#E3E3E3';

  let cursorX = w / 2 - totalWidth / 2;
  const textY = h * 0.44;
  for (let i = 0; i < letters.length; i++) {
    const ch = letters[i];
    const cw = widths[i];
    ctx.fillText(ch, cursorX + cw / 2, textY);
    cursorX += cw + tracking;
  }

  // Selective Nexus Orange precision architectural micro-bar beneath the typography
  ctx.shadowBlur = highlighted ? 16 : 6;
  ctx.shadowColor = highlighted ? 'rgba(250, 48, 2, 0.85)' : 'rgba(250, 48, 2, 0.45)';
  const ruleW = highlighted ? Math.min(totalWidth * 0.72, 260) : 34;
  const ruleH = highlighted ? 4.5 : 3;
  ctx.fillStyle = '#FA3002';
  ctx.fillRect(w / 2 - ruleW / 2, h * 0.78 - ruleH / 2, ruleW, ruleH);

  ctx.restore();
}

function createCapabilityLabelPair(
  label: string,
  maxAnisotropy: number,
): {
  idleCanvas: HTMLCanvasElement;
  activeCanvas: HTMLCanvasElement;
  idleTex: THREE.CanvasTexture;
  activeTex: THREE.CanvasTexture;
  redraw: () => void;
} {
  const makeCanvas = () => {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 176;
    return c;
  };

  const idleCanvas = makeCanvas();
  const activeCanvas = makeCanvas();
  drawCapabilityLabelCanvas(idleCanvas, label, false);
  drawCapabilityLabelCanvas(activeCanvas, label, true);

  const configure = (c: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(maxAnisotropy, 8);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  };

  const idleTex = configure(idleCanvas);
  const activeTex = configure(activeCanvas);

  const redraw = () => {
    drawCapabilityLabelCanvas(idleCanvas, label, false);
    drawCapabilityLabelCanvas(activeCanvas, label, true);
    idleTex.needsUpdate = true;
    activeTex.needsUpdate = true;
  };

  return { idleCanvas, activeCanvas, idleTex, activeTex, redraw };
}

/**
 * Builds each of the five distinctive architectural 3D capability sculptures.
 */
function buildCapabilitySculpture(
  id: CapabilityId,
  obsidianMat: THREE.MeshPhysicalMaterial,
  titaniumMat: THREE.MeshPhysicalMaterial,
  chromeMat: THREE.MeshPhysicalMaterial,
  orangeEmissiveMat: THREE.MeshStandardMaterial,
  glassMat: THREE.MeshPhysicalMaterial,
): BuiltCapabilityRig {
  const group = new THREE.Group();
  group.name = `capability-${id}`;

  const sculpture = new THREE.Group();
  group.add(sculpture);

  // Subtle signature architectural halo ring framing each capability
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.012, 12, 56), titaniumMat);
  outerRing.rotation.x = Math.PI / 2.55;
  sculpture.add(outerRing);

  const accentArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.495, 0.01, 10, 42, Math.PI * 0.95),
    orangeEmissiveMat,
  );
  accentArc.rotation.set(0.35, Math.PI / 5, 0);
  sculpture.add(accentArc);

  const rig: BuiltCapabilityRig = {
    group,
    sculpture,
    emissiveMat: orangeEmissiveMat,
  };

  if (id === 'system') {
    // SYSTEM: Structured modular architectural lattice cube, 8 corner nodes, internal struts & core
    const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.46, 0.46, 0.46));
    const frameLines = new THREE.LineSegments(
      frameGeo,
      new THREE.LineBasicMaterial({
        color: BRAND_COLORS.offwhite,
        transparent: true,
        opacity: 0.58,
      }),
    );
    sculpture.add(frameLines);

    // 3 orthogonal architectural struts
    const strutGeo = new THREE.BoxGeometry(0.46, 0.022, 0.022);
    const strutX = new THREE.Mesh(strutGeo, titaniumMat);
    const strutY = new THREE.Mesh(strutGeo, titaniumMat);
    strutY.rotation.z = Math.PI / 2;
    const strutZ = new THREE.Mesh(strutGeo, titaniumMat);
    strutZ.rotation.y = Math.PI / 2;
    sculpture.add(strutX, strutY, strutZ);

    // 8 modular corner nodes
    const nodeGeo = new THREE.BoxGeometry(0.082, 0.082, 0.082);
    const offsets = [-0.23, 0.23];
    let idx = 0;
    for (const x of offsets) {
      for (const y of offsets) {
        for (const z of offsets) {
          const corner = new THREE.Mesh(nodeGeo, idx % 3 === 0 ? chromeMat : obsidianMat);
          corner.position.set(x, y, z);
          sculpture.add(corner);
          idx++;
        }
      }
    }

    // Translucent inner structural shell + glowing central foundation cube
    const innerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), glassMat);
    const coreCube = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), orangeEmissiveMat);
    sculpture.add(innerGlass, coreCube);
    rig.systemCore = coreCube;
  } else if (id === 'strategy') {
    // STRATEGY: Directional vector compass, faceted precision spearhead & connected trajectory paths
    const beacon = new THREE.Group();
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), obsidianMat);
    body.scale.set(0.88, 1.25, 0.88);
    beacon.add(body);

    // Precision chrome directional wings
    const finGeo = new THREE.BoxGeometry(0.46, 0.024, 0.09);
    const finA = new THREE.Mesh(finGeo, chromeMat);
    finA.rotation.z = 0.22;
    const finB = new THREE.Mesh(finGeo, titaniumMat);
    finB.rotation.y = Math.PI / 2;
    beacon.add(finA, finB);

    // Glowing directional arrow tip pointing upward/forward along growth vector
    const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 4), orangeEmissiveMat);
    arrowTip.position.set(0, 0.34, 0);
    beacon.add(arrowTip);

    // Precision calibrated crosshair ring
    const reticle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.008, 10, 48), chromeMat);
    reticle.rotation.y = Math.PI / 4;
    beacon.add(reticle);

    // Connected path line passing diagonally through the compass
    const pathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, -0.26, -0.12),
      new THREE.Vector3(-0.08, 0.0, 0.04),
      new THREE.Vector3(0.0, 0.36, 0.0),
    ]);
    const pathTube = new THREE.Mesh(
      new THREE.TubeGeometry(pathCurve, 28, 0.011, 8, false),
      orangeEmissiveMat,
    );
    beacon.add(pathTube);

    beacon.rotation.z = -0.34;
    sculpture.add(beacon);
    rig.strategyBeacon = beacon;
  } else if (id === 'creative') {
    // CREATIVE: Expressive sculpted torus-knot, fluid glowing ribbon curve & orbiting pearls
    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.21, 0.056, 96, 16, 2, 3),
      obsidianMat,
    );
    sculpture.add(knot);

    // Fluid expressive glowing wave ribbon
    const ribbonPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24) * Math.PI * 2;
      ribbonPoints.push(
        new THREE.Vector3(Math.cos(t) * 0.33, Math.sin(t * 2) * 0.14, Math.sin(t) * 0.33),
      );
    }
    const ribbonCurve = new THREE.CatmullRomCurve3(ribbonPoints, true);
    const ribbonMesh = new THREE.Mesh(
      new THREE.TubeGeometry(ribbonCurve, 64, 0.012, 8, true),
      orangeEmissiveMat,
    );
    sculpture.add(ribbonMesh);

    const orbiters = new THREE.Group();
    const pearlA = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 20), chromeMat);
    pearlA.position.set(0.32, 0.12, 0.06);
    const pearlB = new THREE.Mesh(new THREE.SphereGeometry(0.04, 18, 18), orangeEmissiveMat);
    pearlB.position.set(-0.28, -0.14, -0.1);
    const centerSpark = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 1), glassMat);
    orbiters.add(pearlA, pearlB, centerSpark);
    sculpture.add(orbiters);
    rig.creativeOrbiters = orbiters;
  } else if (id === 'performance') {
    // PERFORMANCE: Architectural plinth, 5 rising geometric bars, floating data points & growth arc
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.042, 32), titaniumMat);
    plinth.position.y = -0.22;
    sculpture.add(plinth);

    const heights = [0.13, 0.21, 0.3, 0.4, 0.52];
    const bars: THREE.Mesh[] = [];
    const dots: THREE.Mesh[] = [];
    const trendPts: THREE.Vector3[] = [];

    heights.forEach((h, i) => {
      const x = (i - 2) * 0.105;
      const isPeak = i === heights.length - 1;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.066, h, 0.066),
        isPeak ? orangeEmissiveMat : i === 3 ? chromeMat : obsidianMat,
      );
      bar.position.set(x, -0.198 + h / 2, 0);
      bar.userData = { baseHeight: h, baseY: -0.198 + h / 2 };
      sculpture.add(bar);
      bars.push(bar);

      const dotY = -0.198 + h + 0.068;
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(isPeak ? 0.032 : 0.022, 16, 16),
        isPeak || i === 2 ? orangeEmissiveMat : chromeMat,
      );
      dot.position.set(x, dotY, 0.02);
      dot.userData = { baseY: dotY };
      sculpture.add(dot);
      dots.push(dot);
      trendPts.push(new THREE.Vector3(x, dotY, 0.02));
    });

    const trendCurve = new THREE.CatmullRomCurve3(trendPts);
    const trendLine = new THREE.Mesh(
      new THREE.TubeGeometry(trendCurve, 32, 0.008, 8, false),
      orangeEmissiveMat,
    );
    sculpture.add(trendLine);

    rig.performanceBars = bars;
    rig.performanceDots = dots;
  } else {
    // DIGITAL: Interconnected spatial pixel/voxel network lattice with fine 3D mesh edges
    const cluster = new THREE.Group();

    const coreIco = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), glassMat);
    const coreWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.22, 0)),
      new THREE.LineBasicMaterial({
        color: BRAND_COLORS.offwhite,
        transparent: true,
        opacity: 0.42,
      }),
    );
    cluster.add(coreIco, coreWire);

    const voxelCoords: Array<[number, number, number]> = [
      [-0.28, 0.18, 0.14],
      [0.26, 0.22, -0.1],
      [-0.24, -0.2, -0.12],
      [0.28, -0.16, 0.16],
      [0.0, 0.3, 0.04],
      [0.02, -0.29, -0.04],
      [0.32, 0.02, 0.08],
      [-0.31, -0.02, -0.06],
      [0.08, 0.12, 0.28],
      [-0.1, -0.1, -0.26],
    ];

    const voxelGeo = new THREE.BoxGeometry(0.064, 0.064, 0.064);
    const linePositions: number[] = [];

    voxelCoords.forEach(([x, y, z], i) => {
      const mat = i % 3 === 0 ? orangeEmissiveMat : i % 2 === 0 ? chromeMat : obsidianMat;
      const voxel = new THREE.Mesh(voxelGeo, mat);
      voxel.position.set(x, y, z);
      cluster.add(voxel);

      // Connect each pixel node to center and nearest neighbor
      linePositions.push(0, 0, 0, x, y, z);
      const next = voxelCoords[(i + 1) % voxelCoords.length];
      linePositions.push(x, y, z, next[0], next[1], next[2]);
    });

    const netGeo = new THREE.BufferGeometry();
    netGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    const netLines = new THREE.LineSegments(
      netGeo,
      new THREE.LineBasicMaterial({
        color: BRAND_COLORS.offwhite,
        transparent: true,
        opacity: 0.34,
      }),
    );
    cluster.add(netLines);

    sculpture.add(cluster);
    rig.digitalCluster = cluster;
  }

  // Generous invisible raycast hit sphere covering sculpture + nearby label zone
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 14, 14),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.userData = { capabilityId: id };
  group.add(hitMesh);

  return rig;
}

export function HeroNexusScene({ activeDiscipline, onSelectDiscipline }: HeroNexusSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const profile = useQualityProfile();
  const [sceneReady, setSceneReady] = useState(false);
  const [hoveredCapability, setHoveredCapability] = useState<CapabilityId | null>(null);

  const activeDisciplineRef = useRef<DisciplineId>(activeDiscipline);
  const onSelectRef = useRef(onSelectDiscipline);

  useEffect(() => {
    activeDisciplineRef.current = activeDiscipline;
  }, [activeDiscipline]);

  useEffect(() => {
    onSelectRef.current = onSelectDiscipline;
  }, [onSelectDiscipline]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !profile.webglSupported) return;

    let disposed = false;
    let cleanupScene: (() => void) | null = null;
    let idleHandle: number | null = null;
    let timeoutHandle: number | null = null;

    const initScene = () => {
      if (disposed) return;
      const width = Math.max(container.clientWidth, 320);
      const height = Math.max(container.clientHeight, 320);

      // Scene & Renderer
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000000);
      scene.fog = new THREE.FogExp2(0x000000, 0.028);

      const renderer = new THREE.WebGLRenderer({
        antialias: !profile.enableBloom,
        powerPreference: 'default',
        alpha: false,
      });
      renderer.setPixelRatio(profile.dpr);
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.appendChild(renderer.domElement);

      const envMap = createStudioEnvironment(renderer, 'dark');
      scene.environment = envMap;

      // Camera with asymmetric desktop framing (unchanged on desktop >= 960px)
      // and portrait-aware full-bleed mobile background framing (<= 800px) so all 5 capabilities stay legible.
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 80);
      let labelScaleMult = width < 640 ? 1.08 : 1.0;
      let isMobileViewport = width <= 800;
      let baseOverviewCamZ = VANTAGES.overview.cam[2];
      let baseOverviewTargetY = VANTAGES.overview.target[1];

      const applyCameraFraming = (w: number, h: number) => {
        camera.aspect = w / h;
        isMobileViewport = w <= 800;
        const isPortraitMobile = isMobileViewport && h > w;

        if (isPortraitMobile) {
          camera.fov = 50;
          labelScaleMult = w <= 375 ? 1.04 : 1.1;
          // Dynamically compute distance so [-3.05..+3.05] spans comfortably inside narrow portrait widths
          const halfTan = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
          baseOverviewCamZ = THREE.MathUtils.clamp(
            3.15 / (halfTan * Math.max(camera.aspect, 0.44)),
            12.2,
            15.6,
          );
          baseOverviewTargetY = -0.15;
          camera.clearViewOffset();
        } else if (isMobileViewport) {
          camera.fov = 42;
          labelScaleMult = 1.05;
          baseOverviewCamZ = 11.8;
          baseOverviewTargetY = 0.0;
          camera.clearViewOffset();
        } else if (w >= 1200) {
          camera.fov = 36;
          labelScaleMult = 1.0;
          baseOverviewCamZ = VANTAGES.overview.cam[2];
          baseOverviewTargetY = VANTAGES.overview.target[1];
          camera.setViewOffset(w, h, -Math.round(w * 0.215), 0, w, h);
        } else if (w >= 960) {
          camera.fov = 36;
          labelScaleMult = 1.0;
          baseOverviewCamZ = VANTAGES.overview.cam[2];
          baseOverviewTargetY = VANTAGES.overview.target[1];
          camera.setViewOffset(w, h, -Math.round(w * 0.175), 0, w, h);
        } else {
          camera.fov = 40;
          labelScaleMult = 1.0;
          baseOverviewCamZ = VANTAGES.overview.cam[2];
          baseOverviewTargetY = VANTAGES.overview.target[1];
          camera.clearViewOffset();
        }
        camera.updateProjectionMatrix();
      };
      applyCameraFraming(width, height);

      const initialVantage = VANTAGES[activeDisciplineRef.current];
      camera.position.set(
        initialVantage.cam[0],
        initialVantage.cam[1],
        isMobileViewport ? baseOverviewCamZ : initialVantage.cam[2],
      );

      // OrbitControls enabled on desktop/tablet; disabled on mobile full-bleed background so touch scroll & CTAs stay unobstructed
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enabled = !isMobileViewport;
      controls.enableDamping = true;
      controls.dampingFactor = 0.065;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.rotateSpeed = 0.55;
      controls.minPolarAngle = Math.PI * 0.25;
      controls.maxPolarAngle = Math.PI * 0.72;
      controls.target.set(
        initialVantage.target[0],
        isMobileViewport ? baseOverviewTargetY : initialVantage.target[1],
        initialVantage.target[2],
      );
      controls.update();

      let userInteracting = false;
      controls.addEventListener('start', () => {
        userInteracting = true;
        flightActive = false;
      });
      controls.addEventListener('end', () => {
        userInteracting = false;
      });

      // Post-processing (restrained UnrealBloom at half-resolution + 2x MSAA cuts GPU fill-rate ~65% with identical visuals)
      let composer: EffectComposer | null = null;
      let bloomPass: UnrealBloomPass | null = null;
      if (profile.enableBloom) {
        const renderTarget = new THREE.WebGLRenderTarget(width, height, {
          type: THREE.HalfFloatType,
          samples: 2,
        });
        composer = new EffectComposer(renderer, renderTarget);
        composer.setPixelRatio(profile.dpr);
        composer.addPass(new RenderPass(scene, camera));
        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(
            Math.max(1, Math.floor(width * 0.5)),
            Math.max(1, Math.floor(height * 0.5)),
          ),
          0.26,
          0.45,
          0.88,
        );
        composer.addPass(bloomPass);
        composer.addPass(new OutputPass());
      }

      // Studio Lighting Rig
      const hemiLight = new THREE.HemisphereLight(0xf3f5ff, 0x160906, 0.68);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff7f2, 2.25);
      keyLight.position.set(6, 7, 6);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xcdd8f2, 1.55);
      rimLight.position.set(-7, 4, -5);
      scene.add(rimLight);

      const orangeCoreLight = new THREE.PointLight(BRAND_COLORS.orange, 13, 14, 2);
      orangeCoreLight.position.set(0, 0.1, 0.45);
      scene.add(orangeCoreLight);

      // PBR Materials
      const brushedMap = createBrushedMetalRoughnessMap(256);

      const obsidianMetal = new THREE.MeshPhysicalMaterial({
        color: 0x121216,
        metalness: 0.9,
        roughness: 0.25,
        roughnessMap: brushedMap,
        clearcoat: 0.68,
        clearcoatRoughness: 0.15,
        envMapIntensity: 1.5,
      });

      const titaniumMetal = new THREE.MeshPhysicalMaterial({
        color: 0x3b3d46,
        metalness: 0.92,
        roughness: 0.27,
        roughnessMap: brushedMap,
        envMapIntensity: 1.38,
      });

      const chromeAccent = new THREE.MeshPhysicalMaterial({
        color: 0xe3e3e3,
        metalness: 0.94,
        roughness: 0.16,
        envMapIntensity: 1.48,
      });

      const orangeEmissive = new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.orange,
        emissive: new THREE.Color(BRAND_COLORS.orange),
        emissiveIntensity: 2.15,
        roughness: 0.22,
        metalness: 0.1,
      });

      const glassMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.2,
        roughness: 0.08,
        metalness: 0.08,
        ior: 1.45,
        reflectivity: 0.9,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      // Root Ecosystem Group
      const engineRoot = new THREE.Group();
      scene.add(engineRoot);

      // Architectural studio floor grid below the ecosystem
      const floorMat = createStudioFloorMaterial();
      const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), floorMat);
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.position.set(0, -3.1, 0);
      engineRoot.add(floorMesh);

      // Central Nexus Core Monolith (refined proportions so the 5 orbiting capabilities breathe)
      const coreGroup = new THREE.Group();
      engineRoot.add(coreGroup);

      const shellGeo = createNexusExtrudeGeometry({
        scale: 0.007,
        depth: 0.11,
        bevelThickness: 0.036,
        bevelSize: 0.026,
        bevelSegments: 5,
      });

      const frontShell = new THREE.Mesh(shellGeo, obsidianMetal);
      frontShell.position.z = 0.095;
      coreGroup.add(frontShell);

      const backShell = new THREE.Mesh(shellGeo, obsidianMetal);
      backShell.position.z = -0.095;
      coreGroup.add(backShell);

      const innerCoreGeo = createNexusExtrudeGeometry({
        scale: 0.0067,
        depth: 0.085,
        bevelThickness: 0.015,
        bevelSize: 0.013,
        bevelSegments: 3,
      });
      const innerCoreMesh = new THREE.Mesh(innerCoreGeo, orangeEmissive);
      coreGroup.add(innerCoreMesh);

      const glassPlateGeo = new THREE.RingGeometry(0.95, 1.14, 64);
      const frontGlassRing = new THREE.Mesh(glassPlateGeo, glassMaterial);
      frontGlassRing.position.z = 0.34;
      const backGlassRing = new THREE.Mesh(glassPlateGeo, glassMaterial);
      backGlassRing.position.z = -0.34;
      coreGroup.add(frontGlassRing, backGlassRing);

      const coreCollar = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.01, 12, 96), chromeAccent);
      coreGroup.add(coreCollar);

      // Architectural Orbital Rings connecting the ecosystem space
      const ringsGroup = new THREE.Group();
      engineRoot.add(ringsGroup);

      const outerRingGroup = new THREE.Group();
      const outerTrack = new THREE.Mesh(
        new THREE.TorusGeometry(2.74, 0.012, 12, 128),
        titaniumMetal,
      );
      outerRingGroup.add(outerTrack);

      const tickCount = 60;
      const tickGeo = new THREE.BoxGeometry(0.014, 0.078, 0.014);
      const tickInst = new THREE.InstancedMesh(tickGeo, chromeAccent, tickCount);
      const tickDummy = new THREE.Object3D();
      for (let i = 0; i < tickCount; i++) {
        const a = (i / tickCount) * Math.PI * 2;
        const r = 2.83;
        tickDummy.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
        tickDummy.rotation.set(0, 0, a - Math.PI / 2);
        tickDummy.scale.set(1, i % 5 === 0 ? 1.75 : 0.78, 1);
        tickDummy.updateMatrix();
        tickInst.setMatrixAt(i, tickDummy.matrix);
      }
      tickInst.instanceMatrix.needsUpdate = true;
      outerRingGroup.add(tickInst);
      outerRingGroup.rotation.set(0.28, -0.18, 0.12);
      ringsGroup.add(outerRingGroup);

      const middleRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.68, 0.014, 14, 112),
        orangeEmissive,
      );
      middleRing.rotation.set(-0.54, 0.32, -0.2);
      ringsGroup.add(middleRing);

      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.011, 12, 96), titaniumMetal);
      innerRing.rotation.set(0.72, 0.38, 0.22);
      ringsGroup.add(innerRing);

      // 5 Interactive Capability Nodes + Integrated 3D Sprite Typography + Radial Conduits
      interface CapabilityRuntime {
        spec: CapabilityNodeSpec;
        rig: BuiltCapabilityRig;
        radialCurve: THREE.CatmullRomCurve3;
        filamentMat: THREE.ShaderMaterial;
        labelSprite: THREE.Sprite;
        labelMat: THREE.SpriteMaterial;
        idleTex: THREE.CanvasTexture;
        activeTex: THREE.CanvasTexture;
        redrawLabel: () => void;
        isHighlightedTexture: boolean;
      }

      const capabilities: CapabilityRuntime[] = [];
      const capabilityMap = new Map<CapabilityId, CapabilityRuntime>();
      const hitTargets: THREE.Object3D[] = [];
      const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

      CAPABILITY_SPECS.forEach((spec, idx) => {
        const nodeEmissive = orangeEmissive.clone();
        const rig = buildCapabilitySculpture(
          spec.id,
          obsidianMetal,
          titaniumMetal,
          chromeAccent,
          nodeEmissive,
          glassMaterial,
        );
        rig.group.position.copy(spec.basePos);
        engineRoot.add(rig.group);

        // 3D-integrated camera-facing label attached directly to the capability node
        const labelPair = createCapabilityLabelPair(spec.label, maxAnisotropy);
        const labelMat = new THREE.SpriteMaterial({
          map: labelPair.idleTex,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          toneMapped: false,
        });
        const labelSprite = new THREE.Sprite(labelMat);
        labelSprite.position.copy(spec.labelOffset);
        labelSprite.scale.set(1.62, 0.37, 1);
        labelSprite.renderOrder = 10;
        labelSprite.userData = { capabilityId: spec.id };
        rig.group.add(labelSprite);

        rig.group.traverse((child) => {
          if (child.userData?.capabilityId) hitTargets.push(child);
        });

        // Curved radial energy conduit linking central Nexus core to this capability
        const start = spec.basePos.clone().normalize().multiplyScalar(0.86);
        const mid = spec.basePos.clone().multiplyScalar(0.54);
        mid.z += idx % 2 === 0 ? 0.36 : -0.36;
        mid.x += idx === 0 ? 0.18 : 0;
        const radialCurve = new THREE.CatmullRomCurve3([start, mid, spec.basePos.clone()]);
        const tubeGeo = new THREE.TubeGeometry(radialCurve, 44, 0.012, 8, false);
        const filamentMat = createEnergyFilamentMaterial({
          color: BRAND_COLORS.orange,
          baseColor: 0x3b2620,
          speed: 0.44 + idx * 0.05,
          intensity: 0.85,
        });
        const tubeMesh = new THREE.Mesh(tubeGeo, filamentMat);
        engineRoot.add(tubeMesh);

        const runtime: CapabilityRuntime = {
          spec,
          rig,
          radialCurve,
          filamentMat,
          labelSprite,
          labelMat,
          idleTex: labelPair.idleTex,
          activeTex: labelPair.activeTex,
          redrawLabel: labelPair.redraw,
          isHighlightedTexture: false,
        };
        capabilities.push(runtime);
        capabilityMap.set(spec.id, runtime);
      });

      // Ensure crisp Manrope 800 font redraw once web fonts resolve
      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          if (disposed) return;
          capabilities.forEach((c) => c.redrawLabel());
        });
      }

      // 5 Inter-Node Pentagonal Perimeter Links (subtle spatial web unifying all 5 capabilities)
      interface PerimeterRuntime {
        a: CapabilityId;
        b: CapabilityId;
        curve: THREE.CatmullRomCurve3;
        mat: THREE.ShaderMaterial;
      }
      const perimeterLinks: PerimeterRuntime[] = PERIMETER_LINKS.map(([aId, bId], idx) => {
        const aPos = capabilityMap.get(aId)!.spec.basePos;
        const bPos = capabilityMap.get(bId)!.spec.basePos;
        const mid = aPos.clone().add(bPos).multiplyScalar(0.5);
        // Push midpoint slightly outward for an architectural arched orbit link
        mid.multiplyScalar(1.08);
        mid.z += idx % 2 === 0 ? 0.22 : -0.22;
        const curve = new THREE.CatmullRomCurve3([aPos.clone(), mid, bPos.clone()]);
        const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.007, 6, false);
        const mat = createEnergyFilamentMaterial({
          color: BRAND_COLORS.orange,
          baseColor: 0x2a2a30,
          speed: 0.26 + idx * 0.03,
          intensity: 0.45,
        });
        const mesh = new THREE.Mesh(tubeGeo, mat);
        engineRoot.add(mesh);
        return { a: aId, b: bId, curve, mat };
      });

      // Traveling Signal Particles gliding along both Radial & Perimeter pathways (1 draw call!)
      interface SignalPacket {
        curve: THREE.CatmullRomCurve3;
        ownerIds: CapabilityId[];
        offset: number;
        speed: number;
        size: number;
      }
      const signalPackets: SignalPacket[] = [];
      capabilities.forEach((cap, idx) => {
        for (let k = 0; k < 3; k++) {
          signalPackets.push({
            curve: cap.radialCurve,
            ownerIds: [cap.spec.id],
            offset: (k / 3 + idx * 0.17) % 1,
            speed: 0.24 + (idx % 3) * 0.04,
            size: k === 0 ? 1.15 : 0.8,
          });
        }
      });
      perimeterLinks.forEach((link, idx) => {
        for (let k = 0; k < 2; k++) {
          signalPackets.push({
            curve: link.curve,
            ownerIds: [link.a, link.b],
            offset: (k / 2 + idx * 0.21) % 1,
            speed: 0.16 + (idx % 2) * 0.03,
            size: 0.78,
          });
        }
      });

      const packetGeo = new THREE.SphereGeometry(0.032, 10, 10);
      const packetMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const packetInst = new THREE.InstancedMesh(packetGeo, packetMat, signalPackets.length);
      const packetColor = new THREE.Color();
      signalPackets.forEach((_, i) => {
        packetColor.setHex(i % 2 === 0 ? BRAND_COLORS.orange : BRAND_COLORS.offwhite);
        packetInst.setColorAt(i, packetColor);
      });
      if (packetInst.instanceColor) packetInst.instanceColor.needsUpdate = true;
      engineRoot.add(packetInst);

      // Subtle Ambient Depth Dust Particles (1 draw call)
      const pCount = Math.min(profile.particleCount, 120);
      const pGeo = new THREE.OctahedronGeometry(0.022, 0);
      const pMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(BRAND_COLORS.orange),
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.55,
      });
      const particlesMesh = new THREE.InstancedMesh(pGeo, pMat, pCount);
      const particleMeta: Array<{
        radius: number;
        angle: number;
        speed: number;
        yOffset: number;
        tilt: number;
        scale: number;
      }> = [];
      const colorScratch = new THREE.Color();

      for (let i = 0; i < pCount; i++) {
        const radius = 1.9 + (((i * 73) % 100) / 100) * 2.75;
        const angle = (i / pCount) * Math.PI * 2 * 3.7;
        const speed = (0.04 + (((i * 37) % 100) / 100) * 0.09) * (i % 2 === 0 ? 1 : -1);
        const yOffset = (((i * 29) % 100) / 100 - 0.5) * 3.6;
        const tilt = (((i * 19) % 100) / 100 - 0.5) * 0.85;
        const scale = 0.4 + (((i * 53) % 100) / 100) * 0.9;
        particleMeta.push({ radius, angle, speed, yOffset, tilt, scale });

        colorScratch.setHex(i % 5 === 0 ? BRAND_COLORS.orange : 0xc8cad0);
        particlesMesh.setColorAt(i, colorScratch);
      }
      if (particlesMesh.instanceColor) particlesMesh.instanceColor.needsUpdate = true;
      engineRoot.add(particlesMesh);

      // Camera Flight State (smooth arched vantage transitions on click selection)
      let flightActive = false;
      let flightElapsed = 0;
      const flightDuration = 0.9;
      const flightStartCam = new THREE.Vector3();
      const flightEndCam = new THREE.Vector3();
      const flightStartTarget = new THREE.Vector3();
      const flightEndTarget = new THREE.Vector3();
      let lastVantageId: DisciplineId = activeDisciplineRef.current;

      const triggerFlight = (id: DisciplineId) => {
        const v = VANTAGES[id];
        const endCam = new THREE.Vector3(...v.cam);
        const endTarget = new THREE.Vector3(...v.target);

        if (profile.reducedMotion) {
          camera.position.copy(endCam);
          controls.target.copy(endTarget);
          controls.update();
          flightActive = false;
          return;
        }

        flightStartCam.copy(camera.position);
        flightEndCam.copy(endCam);
        flightStartTarget.copy(controls.target);
        flightEndTarget.copy(endTarget);
        flightElapsed = 0;
        flightActive = true;
      };

      // Pointer Parallax & Direct 3D Capability Hover/Click Raycasting
      const pointerNdc = new THREE.Vector2(0, 0);
      const smoothPointer = new THREE.Vector2(0, 0);
      const raycaster = new THREE.Raycaster();
      let hoveredId: CapabilityId | null = null;
      let pointerDownPos = { x: 0, y: 0 };

      let cachedRect = renderer.domElement.getBoundingClientRect();
      const refreshRect = () => {
        cachedRect = renderer.domElement.getBoundingClientRect();
      };

      const updatePointer = (event: PointerEvent) => {
        const rect = cachedRect;
        if (rect.width <= 0 || rect.height <= 0) return;
        pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(hitTargets, false);
        const hitId = (hits[0]?.object?.userData?.capabilityId as CapabilityId | undefined) ?? null;
        if (hitId !== hoveredId) {
          hoveredId = hitId;
          setHoveredCapability(hitId);
        }
        renderer.domElement.style.cursor = hitId
          ? 'pointer'
          : userInteracting
            ? 'grabbing'
            : 'grab';
      };

      const onPointerLeave = () => {
        if (hoveredId !== null) {
          hoveredId = null;
          setHoveredCapability(null);
        }
        pointerNdc.set(0, 0);
      };

      const onPointerDown = (event: PointerEvent) => {
        refreshRect();
        pointerDownPos = { x: event.clientX, y: event.clientY };
      };

      const onPointerUp = (event: PointerEvent) => {
        const dx = event.clientX - pointerDownPos.x;
        const dy = event.clientY - pointerDownPos.y;
        if (Math.hypot(dx, dy) > 6) return; // Drag orbit, not click

        const rect = cachedRect;
        if (rect.width <= 0 || rect.height <= 0) return;
        pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(hitTargets, false);
        const hitId = hits[0]?.object?.userData?.capabilityId as CapabilityId | undefined;
        if (hitId) {
          onSelectRef.current(activeDisciplineRef.current === hitId ? 'overview' : hitId);
        } else if (activeDisciplineRef.current !== 'overview') {
          onSelectRef.current('overview');
        }
      };

      renderer.domElement.addEventListener('pointerenter', refreshRect, { passive: true });
      renderer.domElement.addEventListener('pointermove', updatePointer, { passive: true });
      renderer.domElement.addEventListener('pointerleave', onPointerLeave, { passive: true });
      renderer.domElement.addEventListener('pointerdown', onPointerDown, { passive: true });
      renderer.domElement.addEventListener('pointerup', onPointerUp, { passive: true });

      // Scroll depth linkage (cached heroHeight avoids forced reflow on every scroll tick)
      const heroEl = container.closest('.hero') as HTMLElement | null;
      let cachedHeroHeight = Math.max(heroEl ? heroEl.offsetHeight : window.innerHeight, 1);
      let scrollProgress = 0;
      const onScroll = () => {
        scrollProgress = THREE.MathUtils.clamp(window.scrollY / cachedHeroHeight, 0, 1);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();

      // Responsive ResizeObserver
      const resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nextW = Math.max(Math.round(entry.contentRect.width), 300);
        const nextH = Math.max(Math.round(entry.contentRect.height), 300);
        cachedHeroHeight = Math.max(heroEl ? heroEl.offsetHeight : window.innerHeight, 1);

        applyCameraFraming(nextW, nextH);
        controls.enabled = !isMobileViewport;
        if (isMobileViewport && !flightActive) {
          camera.position.set(0, 0.25, baseOverviewCamZ);
          controls.target.set(0, baseOverviewTargetY, 0);
          controls.update();
        }
        renderer.setSize(nextW, nextH);
        composer?.setSize(nextW, nextH);
        bloomPass?.resolution.set(
          Math.max(1, Math.floor(nextW * 0.5)),
          Math.max(1, Math.floor(nextH * 0.5)),
        );
        refreshRect();
      });
      resizeObserver.observe(container);

      // Render Loop with THREE.Timer + IntersectionObserver visibility pause
      const timer = new THREE.Timer();
      timer.connect(document);

      let isVisible = true;
      const pDummy = new THREE.Object3D();
      const packetPos = new THREE.Vector3();

      const animate = () => {
        if (!isVisible) return;

        timer.update();
        const delta = Math.min(timer.getDelta(), 0.05);
        const elapsed = profile.reducedMotion ? 0 : timer.getElapsed();

        if (activeDisciplineRef.current !== lastVantageId) {
          lastVantageId = activeDisciplineRef.current;
          triggerFlight(lastVantageId);
        }

        if (flightActive) {
          flightElapsed += delta;
          const t = Math.min(flightElapsed / flightDuration, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          camera.position.lerpVectors(flightStartCam, flightEndCam, eased);
          camera.position.y += Math.sin(t * Math.PI) * 0.24;
          controls.target.lerpVectors(flightStartTarget, flightEndTarget, eased);
          if (t >= 1) flightActive = false;
        }

        controls.update();

        // Restrained spatial parallax & subtle breathing so the 5 words remain calm and legible
        smoothPointer.x = THREE.MathUtils.damp(smoothPointer.x, pointerNdc.x, 3.6, delta);
        smoothPointer.y = THREE.MathUtils.damp(smoothPointer.y, pointerNdc.y, 3.6, delta);

        const targetRotY =
          (profile.reducedMotion ? 0 : Math.sin(elapsed * 0.22) * 0.14) +
          smoothPointer.x * 0.22 +
          scrollProgress * 0.65;
        const targetRotX = smoothPointer.y * -0.11 + scrollProgress * 0.18;
        engineRoot.rotation.y = THREE.MathUtils.damp(engineRoot.rotation.y, targetRotY, 4.2, delta);
        engineRoot.rotation.x = THREE.MathUtils.damp(engineRoot.rotation.x, targetRotX, 4.2, delta);
        engineRoot.position.y = THREE.MathUtils.damp(
          engineRoot.position.y,
          (profile.reducedMotion ? 0 : Math.sin(elapsed * 0.75) * 0.055) - scrollProgress * 0.45,
          4.2,
          delta,
        );

        // Restrained central Nexus core rotation & energy pulse
        if (!profile.reducedMotion) {
          coreGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.16;
          coreGroup.rotation.x = Math.cos(elapsed * 0.35) * 0.05;
          orangeEmissive.emissiveIntensity = 2.0 + Math.sin(elapsed * 1.9) * 0.28;
          orangeCoreLight.intensity = 12 + Math.sin(elapsed * 1.9) * 2.0;

          outerRingGroup.rotation.z = 0.12 + elapsed * 0.045;
          middleRing.rotation.z = -0.2 - elapsed * 0.11;
          middleRing.rotation.y = 0.32 + Math.sin(elapsed * 0.35) * 0.09;
          innerRing.rotation.z = 0.22 + elapsed * 0.14;
        }

        const activeFocusId =
          hoveredId ??
          (activeDisciplineRef.current !== 'overview' ? activeDisciplineRef.current : null);

        // Update each of the 5 capabilities (unique motion + hover/selection prominence + 3D label highlight)
        capabilities.forEach((cap, i) => {
          const isSelected = activeDisciplineRef.current === cap.spec.id;
          const isHovered = hoveredId === cap.spec.id;
          const isHighlighted = isSelected || isHovered;
          const boost = isSelected ? 1.0 : isHovered ? 0.85 : 0.0;

          // Gentle per-capability floating trajectory
          const floatY = profile.reducedMotion
            ? 0
            : Math.sin(elapsed * cap.spec.floatSpeed + cap.spec.floatPhase) * cap.spec.floatAmp;
          const floatX = profile.reducedMotion
            ? 0
            : Math.cos(elapsed * (cap.spec.floatSpeed * 0.72) + cap.spec.floatPhase) *
              (cap.spec.floatAmp * 0.45);
          cap.rig.group.position.set(
            cap.spec.basePos.x + floatX,
            cap.spec.basePos.y + floatY,
            cap.spec.basePos.z,
          );

          // Prominence scaling on hover / select
          const targetSculptureScale = 1 + boost * 0.18;
          const nextScale = THREE.MathUtils.damp(
            cap.rig.sculpture.scale.x,
            targetSculptureScale,
            6.5,
            delta,
          );
          cap.rig.sculpture.scale.setScalar(nextScale);

          // Distinct per-capability sculptural motion
          if (!profile.reducedMotion) {
            if (cap.spec.id === 'system') {
              cap.rig.sculpture.rotation.y = elapsed * (0.28 + boost * 0.22);
              cap.rig.sculpture.rotation.x = Math.sin(elapsed * 0.5) * 0.1;
              if (cap.rig.systemCore) {
                cap.rig.systemCore.rotation.y = -elapsed * 0.65;
                cap.rig.systemCore.scale.setScalar(
                  1 + Math.sin(elapsed * 2.0) * 0.08 + boost * 0.15,
                );
              }
            } else if (cap.spec.id === 'strategy') {
              cap.rig.sculpture.rotation.y = Math.sin(elapsed * 0.62) * 0.42 + boost * 0.35;
              cap.rig.sculpture.rotation.x = Math.cos(elapsed * 0.52) * 0.14;
              if (cap.rig.strategyBeacon) {
                cap.rig.strategyBeacon.rotation.y = elapsed * (0.42 + boost * 0.3);
              }
            } else if (cap.spec.id === 'creative') {
              cap.rig.sculpture.rotation.y = elapsed * (0.38 + boost * 0.25);
              cap.rig.sculpture.rotation.x = Math.sin(elapsed * 0.72) * 0.26;
              cap.rig.sculpture.rotation.z = Math.cos(elapsed * 0.54) * 0.16;
              if (cap.rig.creativeOrbiters) {
                cap.rig.creativeOrbiters.rotation.y = -elapsed * 0.85;
                cap.rig.creativeOrbiters.rotation.z = elapsed * 0.48;
              }
            } else if (cap.spec.id === 'performance') {
              cap.rig.sculpture.rotation.y = Math.sin(elapsed * 0.48 + 0.5) * 0.34 + boost * 0.25;
              if (cap.rig.performanceBars && cap.rig.performanceDots) {
                cap.rig.performanceBars.forEach((bar, bi) => {
                  const wave = 1 + Math.sin(elapsed * 1.9 - bi * 0.55) * (0.07 + boost * 0.06);
                  bar.scale.y = wave;
                  const bh = bar.userData.baseHeight as number;
                  bar.position.y = -0.198 + (bh * wave) / 2;
                  const dot = cap.rig.performanceDots![bi];
                  if (dot) {
                    dot.position.y =
                      -0.198 + bh * wave + 0.068 + Math.sin(elapsed * 2.2 + bi) * 0.015;
                  }
                });
              }
            } else if (cap.spec.id === 'digital') {
              cap.rig.sculpture.rotation.y = elapsed * (0.34 + boost * 0.24);
              cap.rig.sculpture.rotation.x = Math.sin(elapsed * 0.58 + i) * 0.18;
              if (cap.rig.digitalCluster) {
                cap.rig.digitalCluster.rotation.z = Math.sin(elapsed * 0.65) * 0.22;
              }
            }
          }

          // Emissive illumination in Nexus Orange on hover / selection
          cap.rig.emissiveMat.emissiveIntensity = THREE.MathUtils.damp(
            cap.rig.emissiveMat.emissiveIntensity,
            1.95 + boost * 2.1,
            6.5,
            delta,
          );

          // Radial conduit pulse intensity
          cap.filamentMat.uniforms.uTime.value = elapsed;
          cap.filamentMat.uniforms.uIntensity.value = THREE.MathUtils.damp(
            cap.filamentMat.uniforms.uIntensity.value,
            activeFocusId && !isHighlighted ? 0.42 : 0.85 + boost * 1.35,
            6,
            delta,
          );

          // Swap 3D sprite label texture cleanly between off-white (#E3E3E3) & Nexus Orange (#FA3002)
          if (cap.isHighlightedTexture !== isHighlighted) {
            cap.isHighlightedTexture = isHighlighted;
            cap.labelMat.map = isHighlighted ? cap.activeTex : cap.idleTex;
            cap.labelMat.needsUpdate = true;
          }
          const targetLabelScaleX = (isHighlighted ? 1.82 : 1.62) * labelScaleMult;
          const targetLabelScaleY = (isHighlighted ? 0.415 : 0.37) * labelScaleMult;
          cap.labelSprite.scale.x = THREE.MathUtils.damp(
            cap.labelSprite.scale.x,
            targetLabelScaleX,
            7,
            delta,
          );
          cap.labelSprite.scale.y = THREE.MathUtils.damp(
            cap.labelSprite.scale.y,
            targetLabelScaleY,
            7,
            delta,
          );
          cap.labelMat.opacity = THREE.MathUtils.damp(
            cap.labelMat.opacity,
            activeFocusId && !isHighlighted ? 0.68 : 1.0,
            6,
            delta,
          );
        });

        // Update inter-node pentagonal web links
        perimeterLinks.forEach((link) => {
          const linked =
            activeFocusId !== null && (link.a === activeFocusId || link.b === activeFocusId);
          link.mat.uniforms.uTime.value = elapsed;
          link.mat.uniforms.uIntensity.value = THREE.MathUtils.damp(
            link.mat.uniforms.uIntensity.value,
            linked ? 1.45 : activeFocusId ? 0.28 : 0.52,
            6,
            delta,
          );
        });

        // Update traveling signal particles along radial & perimeter connections
        for (let i = 0; i < signalPackets.length; i++) {
          const pkt = signalPackets[i];
          const isActivePath = activeFocusId !== null && pkt.ownerIds.includes(activeFocusId);
          const speedMult = isActivePath ? 1.45 : 1.0;
          const u = profile.reducedMotion
            ? pkt.offset
            : (pkt.offset + elapsed * pkt.speed * speedMult) % 1;
          pkt.curve.getPointAt(u, packetPos);
          pDummy.position.copy(packetPos);
          pDummy.rotation.set(0, 0, 0);
          const pulseScale = pkt.size * (isActivePath ? 1.45 : activeFocusId ? 0.65 : 1.0);
          pDummy.scale.setScalar(pulseScale);
          pDummy.updateMatrix();
          packetInst.setMatrixAt(i, pDummy.matrix);
        }
        packetInst.instanceMatrix.needsUpdate = true;

        // Update floor shader
        floorMat.uniforms.uTime.value = elapsed;

        // Update subtle ambient orbital particles
        for (let i = 0; i < pCount; i++) {
          const pm = particleMeta[i];
          const a = pm.angle + elapsed * pm.speed;
          const r = pm.radius;
          pDummy.position.set(
            Math.cos(a) * r,
            pm.yOffset + Math.sin(a * 2 + i) * 0.14,
            Math.sin(a) * r * Math.cos(pm.tilt),
          );
          pDummy.rotation.set(a, a * 0.7, 0);
          pDummy.scale.setScalar(pm.scale);
          pDummy.updateMatrix();
          particlesMesh.setMatrixAt(i, pDummy.matrix);
        }
        particlesMesh.instanceMatrix.needsUpdate = true;

        if (composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }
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
          syncLoop();
        },
        { threshold: 0.01 },
      );
      observer.observe(container);
      document.addEventListener('visibilitychange', syncLoop);

      animate();
      syncLoop();
      setSceneReady(true);

      cleanupScene = () => {
        renderer.setAnimationLoop(null);
        observer.disconnect();
        document.removeEventListener('visibilitychange', syncLoop);
        resizeObserver.disconnect();
        window.removeEventListener('scroll', onScroll);
        renderer.domElement.removeEventListener('pointerenter', refreshRect);
        renderer.domElement.removeEventListener('pointermove', updatePointer);
        renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        controls.dispose();
        composer?.dispose();
        envMap.dispose();
        brushedMap.dispose();
        capabilities.forEach((cap) => {
          cap.idleTex.dispose();
          cap.activeTex.dispose();
        });
        disposeObject3D(scene);
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    };

    const ric = (
      window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      }
    ).requestIdleCallback;
    const cic = (
      window as Window & {
        cancelIdleCallback?: (id: number) => void;
      }
    ).cancelIdleCallback;

    if (typeof ric === 'function') {
      idleHandle = ric(initScene, { timeout: 180 });
    } else {
      timeoutHandle = window.setTimeout(initScene, 60);
    }

    return () => {
      disposed = true;
      if (idleHandle !== null && typeof cic === 'function') cic(idleHandle);
      if (timeoutHandle !== null) window.clearTimeout(timeoutHandle);
      cleanupScene?.();
    };
  }, [
    profile.dpr,
    profile.enableBloom,
    profile.particleCount,
    profile.reducedMotion,
    profile.webglSupported,
  ]);

  if (!profile.webglSupported) {
    return (
      <div
        className="hero-3d-fallback"
        role="img"
        aria-label="Nexus Lab connected ecosystem: System, Strategy, Creative, Performance, and Digital"
      >
        <div className="hero-visual__core">
          <img src="/assets/nexus-lab-icon-offwhite.svg" alt="" />
          <span>
            SYSTEM · STRATEGY · CREATIVE
            <br />
            PERFORMANCE · DIGITAL
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`hero-3d-canvas ${sceneReady ? 'hero-3d-canvas--ready' : ''}`}
      data-active-capability={activeDiscipline}
      data-hovered-capability={hoveredCapability ?? ''}
      role="img"
      aria-label="Interactive 3D Nexus Lab capability ecosystem featuring System, Strategy, Creative, Performance, and Digital orbiting the central Nexus core"
    />
  );
}
