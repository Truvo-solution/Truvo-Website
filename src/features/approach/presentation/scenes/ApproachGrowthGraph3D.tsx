'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  BRAND_COLORS,
  createBrushedMetalRoughnessMap,
  createEnergyFilamentMaterial,
  createStudioEnvironment,
  createStudioFloorMaterial,
  disposeObject3D,
} from '@/shared/lib/three/nexusGeometry';
import { useQualityProfile } from '@/shared/hooks/useQualityProfile';

interface ApproachGrowthGraph3DProps {
  activeStep: number;
}

interface StatItem {
  id: string;
  metric: string;
  restLabel: string;
  fullText: string;
  barIndex: number;
  slotClass: string;
  anchorPos: [number, number, number];
}

const STATS: StatItem[] = [
  {
    id: 'keywords',
    metric: '4,000+',
    restLabel: 'more ranking keywords',
    fullText: '4,000+ more ranking keywords',
    barIndex: 2,
    slotClass: 'growth-stat--keywords',
    anchorPos: [-1.15, 0.32, 0.2],
  },
  {
    id: 'traffic',
    metric: '101%',
    restLabel: 'increase in organic traffic',
    fullText: '101% increase in organic traffic',
    barIndex: 5,
    slotClass: 'growth-stat--traffic',
    anchorPos: [0.55, 1.08, 0.2],
  },
  {
    id: 'conversions',
    metric: '59%',
    restLabel: 'increase in organic conversions',
    fullText: '59% increase in organic conversions',
    barIndex: 7,
    slotClass: 'growth-stat--conversions',
    anchorPos: [1.85, 1.98, 0.2],
  },
];

// Normalized bar heights showing clear exponential organic growth momentum
const BAR_HEIGHTS = [0.34, 0.48, 0.68, 0.86, 1.12, 1.44, 1.84, 2.34];

function createAreaCurtainMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 1 },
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
      uniform float uTime;
      uniform float uProgress;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        float vertical = pow(clamp(vUv.y, 0.0, 1.0), 1.65);
        float reveal = smoothstep(uProgress + 0.02, uProgress - 0.14, vUv.x);
        float shimmer = 0.85 + 0.15 * sin(vUv.x * 12.0 - uTime * 1.8);
        float edgeFade = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
        float alpha = vertical * 0.34 * reveal * shimmer * edgeFade;
        gl_FragColor = vec4(uColor * (0.75 + vertical * 0.7), alpha);
      }
    `,
  });
}

function buildCurtainGeometry(
  curve: THREE.CatmullRomCurve3,
  baseY: number,
  segments = 64,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const pt = curve.getPointAt(u);
    // Bottom vertex on deck
    positions.push(pt.x, baseY, pt.z);
    uvs.push(u, 0);
    // Top vertex on curve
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

export function ApproachGrowthGraph3D({ activeStep }: ApproachGrowthGraph3DProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const svgLinesRef = useRef<Array<SVGLineElement | null>>([null, null, null]);
  const svgDotsRef = useRef<Array<SVGCircleElement | null>>([null, null, null]);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([null, null, null]);

  const [hoveredStat, setHoveredStat] = useState<number | null>(null);
  const [sceneReady, setSceneReady] = useState(false);

  const activeStepRef = useRef(activeStep);
  const hoveredStatRef = useRef<number | null>(hoveredStat);
  const profile = useQualityProfile();

  useEffect(() => {
    activeStepRef.current = activeStep;
  }, [activeStep]);

  useEffect(() => {
    hoveredStatRef.current = hoveredStat;
  }, [hoveredStat]);

  useEffect(() => {
    const host = canvasHostRef.current;
    const stage = stageRef.current;
    if (!host || !stage || !profile.webglSupported) return;

    const width = Math.max(host.clientWidth, 300);
    const height = Math.max(host.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050507);
    scene.fog = new THREE.FogExp2(0x050507, 0.045);

    const renderer = new THREE.WebGLRenderer({
      antialias: !profile.enableBloom,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(profile.dpr, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const envMap = createStudioEnvironment(renderer, 'dark');
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(1.65, 2.35, 6.7);
    camera.lookAt(0.1, 0.55, 0);

    // Multisampled composer with subtle bloom for luminous vermilion accents
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (profile.enableBloom) {
      const rt = new THREE.WebGLRenderTarget(width, height, {
        type: THREE.HalfFloatType,
        samples: 4,
      });
      composer = new EffectComposer(renderer, rt);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.28, 0.48, 0.82);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Refined studio lighting
    const hemi = new THREE.HemisphereLight(0xf3f5ff, 0x160906, 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6f0, 2.2);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc9d7f0, 1.5);
    rimLight.position.set(-6, 4, -4);
    scene.add(rimLight);

    const orangeGlow = new THREE.PointLight(BRAND_COLORS.orange, 12, 12, 2);
    orangeGlow.position.set(1.8, 1.9, 1.1);
    scene.add(orangeGlow);

    const brushedMap = createBrushedMetalRoughnessMap(256);

    // Materials
    const deckMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b0b0f,
      metalness: 0.86,
      roughness: 0.28,
      roughnessMap: brushedMap,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.4,
    });

    const titaniumTrimMat = new THREE.MeshPhysicalMaterial({
      color: 0x454752,
      metalness: 0.94,
      roughness: 0.22,
      envMapIntensity: 1.4,
    });

    const barObsidianMat = new THREE.MeshPhysicalMaterial({
      color: 0x141419,
      metalness: 0.88,
      roughness: 0.24,
      roughnessMap: brushedMap,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.55,
    });

    const barPeakMat = new THREE.MeshPhysicalMaterial({
      color: 0x1d110f,
      metalness: 0.78,
      roughness: 0.2,
      clearcoat: 0.85,
      emissive: new THREE.Color(BRAND_COLORS.orange),
      emissiveIntensity: 0.28,
      envMapIntensity: 1.6,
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
      emissiveIntensity: 2.35,
      roughness: 0.18,
      metalness: 0.12,
    });

    const offwhiteEmissiveMat = new THREE.MeshStandardMaterial({
      color: BRAND_COLORS.offwhite,
      emissive: new THREE.Color(BRAND_COLORS.offwhite),
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.4,
    });

    // Root Analytics Object Group
    const root = new THREE.Group();
    root.position.set(-0.08, -0.58, 0);
    scene.add(root);

    // Subtle fading radial floor grid beneath the floating deck
    const floorMat = createStudioFloorMaterial();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.34;
    root.add(floor);

    // Architectural floating obsidian analytics deck
    const deckW = 4.9;
    const deckD = 2.15;
    const deckH = 0.14;
    const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(deckW, deckH, deckD), deckMat);
    deckMesh.position.y = -deckH / 2;
    root.add(deckMesh);

    // Hairline brushed titanium perimeter frame around the deck
    const rimEdges = new THREE.EdgesGeometry(
      new THREE.BoxGeometry(deckW + 0.015, deckH + 0.015, deckD + 0.015),
    );
    const rimLine = new THREE.LineSegments(
      rimEdges,
      new THREE.LineBasicMaterial({ color: 0x5c5e66, transparent: true, opacity: 0.55 }),
    );
    rimLine.position.y = -deckH / 2;
    root.add(rimLine);

    // Translucent smoked-glass back measurement plane with subtle horizontal calibration rules
    const backGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(deckW - 0.18, 2.75),
      new THREE.MeshPhysicalMaterial({
        color: 0x16161b,
        transparent: true,
        opacity: 0.24,
        roughness: 0.1,
        metalness: 0.1,
        clearcoat: 1.0,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    backGlass.position.set(0, 1.38, -0.68);
    root.add(backGlass);

    for (let r = 0; r < 4; r++) {
      const y = 0.45 + r * 0.62;
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(deckW - 0.36, 0.008, 0.008),
        r === 3 ? orangeEmissiveMat : titaniumTrimMat,
      );
      rail.position.set(0, y, -0.66);
      root.add(rail);
    }

    // 8 Ascending Sculpted Architectural Bars (Hybrid Bar + Line)
    const barSpacing = 0.56;
    const startX = -((BAR_HEIGHTS.length - 1) * barSpacing) / 2;
    const barEntries: Array<{
      group: THREE.Group;
      body: THREE.Mesh;
      cap: THREE.Mesh;
      capGlow: THREE.Mesh;
      targetH: number;
      baseX: number;
    }> = [];
    const curveControlPts: THREE.Vector3[] = [];

    BAR_HEIGHTS.forEach((h, i) => {
      const x = startX + i * barSpacing;
      const g = new THREE.Group();
      g.position.set(x, 0, -0.18);

      const isPeak = i >= 5;
      const bodyGeo = new THREE.BoxGeometry(0.32, 1, 0.36);
      bodyGeo.translate(0, 0.5, 0);
      const body = new THREE.Mesh(bodyGeo, isPeak ? barPeakMat : barObsidianMat);
      g.add(body);

      // Frosted glass crown floating cleanly atop each bar
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.38), glassCapMat);
      g.add(cap);

      // Precision hairline edge strip along the front top crest
      const capGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.33, 0.02, 0.025),
        isPeak ? orangeEmissiveMat : offwhiteEmissiveMat,
      );
      g.add(capGlow);

      root.add(g);
      barEntries.push({ group: g, body, cap, capGlow, targetH: h, baseX: x });

      // Curve sits gracefully in front of & above the bar crests
      curveControlPts.push(new THREE.Vector3(x, h + 0.16, 0.24));
    });

    // Sweeping Upward 3D Growth Curve (Luminous GLSL Energy Tube + Translucent Area Curtain)
    const growthCurve = new THREE.CatmullRomCurve3(curveControlPts, false, 'catmullrom', 0.45);
    const tubeGeo = new THREE.TubeGeometry(growthCurve, 128, 0.036, 14, false);
    const tubeMat = createEnergyFilamentMaterial({
      color: BRAND_COLORS.orange,
      baseColor: 0x7c1c06,
      speed: 0.46,
      intensity: 1.75,
    });
    const curveMesh = new THREE.Mesh(tubeGeo, tubeMat);
    root.add(curveMesh);

    // Secondary crisp metallic carrier wire just beneath the glowing trajectory
    const wirePts = curveControlPts.map((p) => p.clone().add(new THREE.Vector3(0, -0.055, -0.02)));
    const wireCurve = new THREE.CatmullRomCurve3(wirePts, false, 'catmullrom', 0.45);
    const wireMesh = new THREE.Mesh(
      new THREE.TubeGeometry(wireCurve, 96, 0.008, 8, false),
      titaniumTrimMat,
    );
    root.add(wireMesh);

    // Glowing area-under-curve curtain
    const curtainGeo = buildCurtainGeometry(growthCurve, 0.01, 72);
    const curtainMat = createAreaCurtainMaterial();
    const curtainMesh = new THREE.Mesh(curtainGeo, curtainMat);
    root.add(curtainMesh);

    // 3 Milestone Beacons on the curve (linked directly to the 3 floating HTML stat cards!)
    const milestoneNodes: Array<{
      group: THREE.Group;
      halo: THREE.Mesh;
      coreMat: THREE.MeshStandardMaterial;
      worldAnchor: THREE.Object3D;
      curvePt: THREE.Vector3;
    }> = [];

    STATS.forEach((stat) => {
      const pt = curveControlPts[stat.barIndex].clone();
      const g = new THREE.Group();
      g.position.copy(pt);

      const coreMat = orangeEmissiveMat.clone();
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), coreMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.012, 12, 48), titaniumTrimMat);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.009, 10, 48), coreMat);
      halo.rotation.x = Math.PI / 2.2;

      // Vertical hairline drop-pin connecting curve beacon down to the deck
      const pinGeo = new THREE.CylinderGeometry(0.006, 0.006, pt.y, 6);
      pinGeo.translate(0, -pt.y / 2, 0);
      const pin = new THREE.Mesh(
        pinGeo,
        new THREE.MeshBasicMaterial({
          color: BRAND_COLORS.offwhite,
          transparent: true,
          opacity: 0.25,
        }),
      );

      const worldAnchor = new THREE.Object3D();
      worldAnchor.position.set(0, 0.14, 0);
      g.add(core, ring, halo, pin, worldAnchor);
      root.add(g);

      milestoneNodes.push({ group: g, halo, coreMat, worldAnchor, curvePt: pt });
    });

    // Subtle upward-drifting instanced micro-sparks
    const sparkCount = profile.isMobile ? 24 : 44;
    const sparkGeo = new THREE.OctahedronGeometry(0.022, 0);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xff6e40 });
    const sparks = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    const sparkSeeds = Array.from({ length: sparkCount }, (_, i) => ({
      x: (((i * 61) % 100) / 100 - 0.5) * 4.6,
      z: (((i * 37) % 100) / 100 - 0.5) * 1.9,
      phase: (i / sparkCount) * Math.PI * 2,
      speed: 0.18 + (((i * 29) % 100) / 100) * 0.24,
      scale: 0.5 + (((i * 43) % 100) / 100) * 0.9,
    }));
    root.add(sparks);

    // Pointer hover tilt across the 3D module
    const pointer = { x: 0, y: 0 };
    const smoothPointer = { x: 0, y: 0 };

    const onPointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave, { passive: true });

    // Resize handling
    let hostW = width;
    let hostH = height;
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      hostW = Math.max(Math.round(entry.contentRect.width), 280);
      hostH = Math.max(Math.round(entry.contentRect.height), 280);
      camera.aspect = hostW / hostH;
      camera.fov = hostW < 460 ? 44 : 34;
      camera.updateProjectionMatrix();
      renderer.setSize(hostW, hostH);
      composer?.setSize(hostW, hostH);
      bloomPass?.resolution.set(hostW, hostH);
    });
    resizeObserver.observe(host);

    // Scratch vectors for live 3D-to-2D SVG leader line projection
    const projVec = new THREE.Vector3();
    const dummy = new THREE.Object3D();
    const lookTarget = new THREE.Vector3(0.05, 0.55, 0);

    const timer = new THREE.Timer();
    timer.connect(document);

    let isVisible = false;
    let hasEntered = profile.reducedMotion;
    let introProgress = profile.reducedMotion ? 1 : 0;

    // Camera vantages aligned to the 4 process steps (Discover -> Define -> Create -> Improve)
    const stepCameras: Array<[number, number, number]> = [
      [1.75, 2.38, 6.75],
      [1.15, 2.25, 6.45],
      [0.65, 2.15, 6.35],
      [1.95, 2.48, 6.55],
    ];

    const animate = () => {
      if (!isVisible && hasEntered) return;

      timer.update();
      const delta = Math.min(timer.getDelta(), 0.05);
      const elapsed = profile.reducedMotion ? 0 : timer.getElapsed();

      if (hasEntered && introProgress < 1) {
        introProgress = Math.min(1, introProgress + delta * 0.95);
      }
      const easedIntro = 1 - Math.pow(1 - introProgress, 3);

      // Smooth camera glide synced to active process step + hovered stat
      const stepIdx = Math.max(0, Math.min(stepCameras.length - 1, activeStepRef.current));
      const baseCam = stepCameras[stepIdx];
      const hStat = hoveredStatRef.current;

      smoothPointer.x = THREE.MathUtils.damp(smoothPointer.x, pointer.x, 4.5, delta);
      smoothPointer.y = THREE.MathUtils.damp(smoothPointer.y, pointer.y, 4.5, delta);

      const statFocusX = hStat === 0 ? -0.55 : hStat === 1 ? 0.15 : hStat === 2 ? 0.72 : 0;
      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        baseCam[0] + statFocusX * 0.65 + smoothPointer.x * 0.45,
        3.6,
        delta,
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        baseCam[1] - smoothPointer.y * 0.28,
        3.6,
        delta,
      );
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        baseCam[2] - (hStat !== null ? 0.35 : 0),
        3.6,
        delta,
      );
      lookTarget.x = THREE.MathUtils.damp(lookTarget.x, 0.08 + statFocusX * 0.3, 4, delta);
      lookTarget.y = THREE.MathUtils.damp(lookTarget.y, 0.56, 4, delta);
      camera.lookAt(lookTarget);

      // Subtle breathing float on the entire analytics sculpture
      root.rotation.y = THREE.MathUtils.damp(
        root.rotation.y,
        -0.22 +
          smoothPointer.x * 0.12 +
          (profile.reducedMotion ? 0 : Math.sin(elapsed * 0.45) * 0.04),
        4.5,
        delta,
      );
      root.position.y = -0.58 + (profile.reducedMotion ? 0 : Math.sin(elapsed * 0.85) * 0.04);

      // Staggered ascending bar extrusion
      barEntries.forEach((bar, i) => {
        const localStart = i * 0.06;
        const localT = THREE.MathUtils.clamp((introProgress - localStart) / 0.52, 0, 1);
        const eased = 1 - Math.pow(1 - localT, 3);
        const isHighlighted =
          (hStat !== null && STATS[hStat]?.barIndex === i) ||
          (hStat === null && Math.floor(i / 2) === stepIdx);
        const liftBoost = isHighlighted ? 0.1 : 0;
        const h = Math.max(0.02, bar.targetH * eased + liftBoost);

        bar.body.scale.y = THREE.MathUtils.damp(bar.body.scale.y, h, 7, delta);
        bar.cap.position.y = bar.body.scale.y + 0.05;
        bar.capGlow.position.set(0, bar.body.scale.y + 0.015, 0.185);
      });

      // Shaders & luminous peak glow
      tubeMat.uniforms.uTime.value = elapsed;
      tubeMat.uniforms.uIntensity.value = (hStat !== null ? 2.15 : 1.7) * easedIntro;
      curtainMat.uniforms.uTime.value = elapsed;
      curtainMat.uniforms.uProgress.value = easedIntro;
      floorMat.uniforms.uTime.value = elapsed;
      orangeGlow.intensity =
        10 + (profile.reducedMotion ? 0 : Math.sin(elapsed * 2.0) * 2.2) + (hStat !== null ? 3 : 0);

      // Milestone nodes
      milestoneNodes.forEach((node, idx) => {
        const isFocus = hStat === idx;
        const targetScale = (isFocus ? 1.38 : 1.0) * easedIntro;
        const nextScale = THREE.MathUtils.damp(node.group.scale.x, targetScale, 6.5, delta);
        node.group.scale.setScalar(Math.max(0.001, nextScale));
        node.coreMat.emissiveIntensity = THREE.MathUtils.damp(
          node.coreMat.emissiveIntensity,
          isFocus ? 3.5 : 2.1,
          6,
          delta,
        );
        if (!profile.reducedMotion) {
          node.group.rotation.y = elapsed * (0.6 + idx * 0.15);
          node.halo.rotation.z = -elapsed * (0.8 + (isFocus ? 0.9 : 0));
        }
      });

      // Upward-drifting sparks
      for (let i = 0; i < sparkCount; i++) {
        const s = sparkSeeds[i];
        const cycle = (s.phase + elapsed * s.speed) % 2.8;
        dummy.position.set(s.x, 0.1 + cycle, s.z);
        dummy.rotation.set(elapsed + i, elapsed * 0.6, 0);
        const fade = Math.sin((cycle / 2.8) * Math.PI);
        dummy.scale.setScalar(s.scale * fade * easedIntro);
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;

      root.updateMatrixWorld(true);

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Project 3D milestone beacons to 2D viewport coordinates for exact SVG leader lines
      const hostRect = host.getBoundingClientRect();

      milestoneNodes.forEach((node, idx) => {
        const lineEl = svgLinesRef.current[idx];
        const dotEl = svgDotsRef.current[idx];
        const cardEl = cardRefs.current[idx];
        if (!lineEl || !dotEl || !cardEl) return;

        node.worldAnchor.getWorldPosition(projVec);
        projVec.project(camera);

        const sx = (projVec.x * 0.5 + 0.5) * hostW;
        const sy = (-projVec.y * 0.5 + 0.5) * hostH;

        const cRect = cardEl.getBoundingClientRect();
        const cardLeft = cRect.left - hostRect.left;
        const cardTop = cRect.top - hostRect.top;
        const cx = cardLeft + cRect.width * 0.5;
        const cy = sy > cardTop + cRect.height * 0.5 ? cardTop + cRect.height : cardTop;

        lineEl.setAttribute('x1', sx.toFixed(1));
        lineEl.setAttribute('y1', sy.toFixed(1));
        lineEl.setAttribute('x2', cx.toFixed(1));
        lineEl.setAttribute('y2', cy.toFixed(1));

        dotEl.setAttribute('cx', sx.toFixed(1));
        dotEl.setAttribute('cy', sy.toFixed(1));
      });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) {
          hasEntered = true;
          renderer.setAnimationLoop(animate);
        } else {
          renderer.setAnimationLoop(null);
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(stage);

    // Render initial frame so viewport is immediately populated
    animate();
    setSceneReady(true);

    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      resizeObserver.disconnect();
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
    profile.isMobile,
    profile.reducedMotion,
    profile.webglSupported,
  ]);

  return (
    <div
      ref={stageRef}
      className={`approach-growth-module ${sceneReady ? 'approach-growth-module--ready' : ''}`}
      aria-label="3D organic growth performance graph showing 59% increase in organic conversions, 101% increase in organic traffic, and 4,000+ more ranking keywords"
    >
      {/* Top architectural UI header strip */}
      <div className="approach-growth-module__bar">
        <span className="approach-growth-module__tag">
          <i aria-hidden="true" /> ORGANIC GROWTH OUTCOME
        </span>
        <span className="approach-growth-module__meta">SEO PERFORMANCE · LIVE 3D</span>
      </div>

      {/* Interactive 3D WebGL viewport */}
      <div className="approach-growth-module__viewport">
        {profile.webglSupported ? (
          <div ref={canvasHostRef} className="approach-growth-module__canvas" aria-hidden="true" />
        ) : (
          <div className="approach-growth-module__fallback" aria-hidden="true" />
        )}

        {/* Dynamic SVG leader lines anchoring each floating stat card to its 3D curve beacon */}
        <svg className="approach-growth-module__leaders" aria-hidden="true">
          {STATS.map((stat, idx) => (
            <g
              key={stat.id}
              className={`growth-leader ${hoveredStat === idx ? 'growth-leader--active' : ''}`}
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
                r={hoveredStat === idx ? 4.5 : 3}
              />
            </g>
          ))}
        </svg>

        {/* Three Floating Micro-UI Stat Callout Cards */}
        <div className="growth-stats-layer">
          {STATS.map((stat, idx) => (
            <button
              key={stat.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              type="button"
              className={`growth-stat ${stat.slotClass} ${hoveredStat === idx ? 'growth-stat--active' : ''}`}
              aria-label={stat.fullText}
              onMouseEnter={() => setHoveredStat(idx)}
              onMouseLeave={() => setHoveredStat(null)}
              onFocus={() => setHoveredStat(idx)}
              onBlur={() => setHoveredStat(null)}
              onClick={() => setHoveredStat((cur) => (cur === idx ? null : idx))}
            >
              <span className="growth-stat__dot" aria-hidden="true" />
              <span className="growth-stat__content">
                <strong className="growth-stat__metric">{stat.metric}</strong>{' '}
                <span className="growth-stat__label">{stat.restLabel}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Subtle bottom telemetry footer */}
      <div className="approach-growth-module__footer">
        <span>COMPOUNDING SEARCH MOMENTUM</span>
        <span>HOVER METRICS TO INSPECT CURVE</span>
      </div>
    </div>
  );
}
