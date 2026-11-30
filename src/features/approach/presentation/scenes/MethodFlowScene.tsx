'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  BRAND_COLORS,
  createEnergyFilamentMaterial,
  createStudioEnvironment,
  disposeObject3D,
} from '@/shared/lib/three/nexusGeometry';
import { useQualityProfile } from '@/shared/hooks/useQualityProfile';

interface MethodFlowSceneProps {
  activeStep: number;
}

const NODE_POSITIONS: Array<[number, number, number]> = [
  [-4.2, -0.32, 0.25],
  [-1.4, 0.28, -0.35],
  [1.4, -0.14, 0.42],
  [4.2, 0.44, -0.15],
];

export function MethodFlowScene({ activeStep }: MethodFlowSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeStepRef = useRef(activeStep);
  const profile = useQualityProfile();

  useEffect(() => {
    activeStepRef.current = activeStep;
  }, [activeStep]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !profile.webglSupported) return;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 160);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050507);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(profile.dpr, 1.75));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const envMap = createStudioEnvironment(renderer, 'dark');
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 1.15, 7.6);
    camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0xf3f5ff, 0x1a0b08, 0.7);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xffffff, 1.8);
    dir.position.set(4, 6, 6);
    scene.add(dir);

    const root = new THREE.Group();
    scene.add(root);

    // Curved 3D trajectory spline connecting Discover -> Define -> Create -> Improve
    const pts = NODE_POSITIONS.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
    const tubeGeo = new THREE.TubeGeometry(curve, 120, 0.036, 12, false);
    const tubeMat = createEnergyFilamentMaterial({
      color: BRAND_COLORS.orange,
      speed: 0.42,
      intensity: 1.55,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    root.add(tubeMesh);

    // Secondary delicate wireframe rail parallel to the main signal
    const upperPts = pts.map((p) => p.clone().add(new THREE.Vector3(0, 0.24, -0.15)));
    const railCurve = new THREE.CatmullRomCurve3(upperPts);
    const railGeo = new THREE.TubeGeometry(railCurve, 96, 0.008, 6, false);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x6b6d76,
      metalness: 0.9,
      roughness: 0.3,
    });
    root.add(new THREE.Mesh(railGeo, railMat));

    // 4 Architectural Milestone Beacons
    const metalMat = new THREE.MeshPhysicalMaterial({
      color: 0x1c1d22,
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.6,
    });
    const nodes: Array<{
      group: THREE.Group;
      halo: THREE.Mesh;
      coreMat: THREE.MeshStandardMaterial;
    }> = [];

    pts.forEach((pt) => {
      const g = new THREE.Group();
      g.position.copy(pt);

      const coreMat = new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.orange,
        emissive: new THREE.Color(BRAND_COLORS.orange),
        emissiveIntensity: 1.2,
        roughness: 0.2,
      });

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), coreMat);
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 14, 48), metalMat);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.012, 10, 48), coreMat);
      halo.rotation.x = Math.PI / 2.4;

      g.add(core, outer, halo);
      root.add(g);
      nodes.push({ group: g, halo, coreMat });
    });

    // Instanced flowing signal sparks along the spline
    const sparkCount = profile.isMobile ? 20 : 36;
    const sparkGeo = new THREE.OctahedronGeometry(0.04, 0);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xff7043 });
    const sparks = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    root.add(sparks);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.round(entry.contentRect.width), 240);
      const h = Math.max(Math.round(entry.contentRect.height), 150);
      camera.aspect = w / h;
      camera.fov = w < 640 ? 48 : 34;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const timer = new THREE.Timer();
    timer.connect(document);
    let visible = false;
    const lookTarget = new THREE.Vector3(0, 0, 0);
    const dummy = new THREE.Object3D();
    const posScratch = new THREE.Vector3();

    const animate = () => {
      if (!visible) return;
      timer.update();
      const delta = Math.min(timer.getDelta(), 0.05);
      const elapsed = profile.reducedMotion ? 0 : timer.getElapsed();

      tubeMat.uniforms.uTime.value = elapsed;

      const idx = Math.max(0, Math.min(pts.length - 1, activeStepRef.current));
      const focusPt = pts[idx];

      // Subtle camera glide toward active process milestone
      const targetCamX = focusPt.x * 0.42;
      const targetCamY = 1.05 + focusPt.y * 0.35;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 3.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 3.5, delta);
      lookTarget.x = THREE.MathUtils.damp(lookTarget.x, focusPt.x * 0.32, 3.8, delta);
      lookTarget.y = THREE.MathUtils.damp(lookTarget.y, focusPt.y * 0.25, 3.8, delta);
      camera.lookAt(lookTarget);

      nodes.forEach((node, i) => {
        const isActive = i === idx;
        const targetScale = isActive ? 1.32 : 0.92;
        const nextScale = THREE.MathUtils.damp(node.group.scale.x, targetScale, 5.5, delta);
        node.group.scale.setScalar(nextScale);
        node.coreMat.emissiveIntensity = THREE.MathUtils.damp(
          node.coreMat.emissiveIntensity,
          isActive ? 2.8 : 0.9,
          5.5,
          delta,
        );
        if (!profile.reducedMotion) {
          node.group.rotation.y = elapsed * (0.55 + i * 0.1);
          node.halo.rotation.z = -elapsed * (0.75 + (isActive ? 0.8 : 0));
        }
      });

      for (let i = 0; i < sparkCount; i++) {
        const t = (i / sparkCount + elapsed * 0.14) % 1;
        curve.getPointAt(t, posScratch);
        const angle = t * Math.PI * 10 + i;
        posScratch.y += Math.sin(angle) * 0.14;
        posScratch.z += Math.cos(angle) * 0.14;
        dummy.position.copy(posScratch);
        dummy.rotation.set(angle, angle * 0.5, 0);
        dummy.scale.setScalar(0.75 + Math.sin(t * Math.PI) * 0.65);
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) {
          renderer.setAnimationLoop(animate);
        } else {
          renderer.setAnimationLoop(null);
        }
      },
      { threshold: 0.02 },
    );
    observer.observe(container);

    renderer.render(scene, camera);

    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      resizeObserver.disconnect();
      envMap.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [profile.dpr, profile.isMobile, profile.reducedMotion, profile.webglSupported]);

  if (!profile.webglSupported) return null;

  return (
    <div
      ref={containerRef}
      className="method-flow-3d"
      role="img"
      aria-label="3D interactive pathway connecting Discover, Define, Create, and Improve"
    />
  );
}
