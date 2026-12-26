'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  BRAND_COLORS,
  createBrushedMetalRoughnessMap,
  createStudioEnvironment,
  disposeObject3D,
} from '@/shared/lib/three/nexusGeometry';
import { useQualityProfile } from '@/shared/hooks/useQualityProfile';
import type { WorkConcept } from '@/features/work/domain/work';

interface WorkConceptCanvasProps {
  category: WorkConcept['category'];
  hovered: boolean;
}

export function WorkConceptCanvas({ category, hovered }: WorkConceptCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef(hovered);
  const pointerRef = useRef({ x: 0, y: 0 });
  const profile = useQualityProfile();

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !profile.webglSupported) return;

    const width = Math.max(container.clientWidth, 240);
    const height = Math.max(container.clientHeight, 220);

    const scene = new THREE.Scene();
    const bgHex =
      category === 'Brand' ? 0x171717 : category === 'Creative' ? BRAND_COLORS.orange : 0xdcdcd6;
    scene.background = new THREE.Color(bgHex);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'default',
    });
    renderer.setPixelRatio(Math.min(profile.dpr, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = category === 'Digital' ? 1.15 : 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const envMode = category === 'Brand' ? 'dark' : category === 'Creative' ? 'vermilion' : 'paper';
    const envMap = createStudioEnvironment(renderer, envMode);
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 40);
    camera.position.set(0, 0.35, 5.2);
    camera.lookAt(0, 0, 0);

    // Lighting
    const hemi = new THREE.HemisphereLight(
      0xffffff,
      category === 'Digital' ? 0x8e8e88 : 0x190d09,
      0.9,
    );
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(4, 5, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(
      category === 'Creative' ? 0xfff0e6 : BRAND_COLORS.orange,
      category === 'Digital' ? 1.1 : 1.8,
    );
    rim.position.set(-5, -2, 3);
    scene.add(rim);

    const brushedMap = category === 'Digital' ? null : createBrushedMetalRoughnessMap(128);
    const root = new THREE.Group();
    scene.add(root);

    const animatedParts: THREE.Object3D[] = [];

    if (category === 'Brand') {
      // Sculpted Obsidian & Vermilion Aperture Lens System
      const obsidianMat = new THREE.MeshPhysicalMaterial({
        color: 0x131316,
        metalness: 0.9,
        roughness: 0.24,
        roughnessMap: brushedMap,
        clearcoat: 0.7,
        envMapIntensity: 1.5,
      });
      const orangeMat = new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.orange,
        emissive: new THREE.Color(BRAND_COLORS.orange),
        emissiveIntensity: 1.15,
        roughness: 0.22,
        metalness: 0.2,
      });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xf4f4f6,
        transparent: true,
        opacity: 0.32,
        roughness: 0.06,
        metalness: 0.1,
        clearcoat: 1,
      });

      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.08, 20, 72), obsidianMat);
      const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 18, 64), orangeMat);
      midRing.rotation.x = 0.4;
      const innerLens = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 1), glassMat);
      const focalCore = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 24), orangeMat);

      // Architectural framing blades
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 0.05), obsidianMat);
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
        blade.position.set(Math.cos(angle) * 1.25, Math.sin(angle) * 1.25, 0.12);
        blade.rotation.z = angle;
        outerRing.add(blade);
      }

      root.add(outerRing, midRing, innerLens, focalCore);
      animatedParts.push(outerRing, midRing, innerLens);
    } else if (category === 'Creative') {
      // Dynamic Kinetic Monolith Slabs on Bold Vermilion Stage
      const matteBlack = new THREE.MeshPhysicalMaterial({
        color: 0x0b0b0d,
        metalness: 0.75,
        roughness: 0.28,
        roughnessMap: brushedMap,
        clearcoat: 0.5,
      });
      const chromeMat = new THREE.MeshPhysicalMaterial({
        color: 0xf3f3f3,
        metalness: 0.92,
        roughness: 0.14,
      });

      const knot = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.76, 0.2, 110, 18, 2, 3),
        matteBlack,
      );
      root.add(knot);
      animatedParts.push(knot);

      // Orbiting kinetic architectural ribs
      const ribGroup = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 1.55, 0.08),
          i % 2 === 0 ? matteBlack : chromeMat,
        );
        const a = (i / 6) * Math.PI * 2;
        slab.position.set(Math.cos(a) * 1.32, Math.sin(a) * 0.22, Math.sin(a) * 1.32);
        slab.rotation.set(0.32, -a, 0.42);
        ribGroup.add(slab);
      }
      root.add(ribGroup);
      animatedParts.push(ribGroup);
    } else {
      // Digital: Isometric Floating Layered Interface Architecture on Alabaster Stage
      const darkSlate = new THREE.MeshPhysicalMaterial({
        color: 0x111114,
        metalness: 0.7,
        roughness: 0.25,
        clearcoat: 0.4,
      });
      const glassLayer = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.56,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1,
      });
      const orangeAccent = new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.orange,
        emissive: new THREE.Color(BRAND_COLORS.orange),
        emissiveIntensity: 0.55,
        roughness: 0.24,
        metalness: 0.15,
      });

      const isoGroup = new THREE.Group();
      isoGroup.rotation.set(0.48, -0.56, 0.06);

      const baseCard = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.1), darkSlate);
      baseCard.position.z = -0.35;

      const midCard = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.15, 0.06), glassLayer);
      midCard.position.set(0.12, 0.06, 0.08);

      const headerBar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.16, 0.08), orangeAccent);
      headerBar.position.set(-0.28, 0.34, 0.32);

      const metricA = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.07), darkSlate);
      metricA.position.set(-0.46, -0.14, 0.36);

      const metricB = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.07), darkSlate);
      metricB.position.set(0.28, -0.07, 0.44);

      const ctaOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 24), orangeAccent);
      ctaOrb.position.set(0.84, -0.32, 0.62);

      isoGroup.add(baseCard, midCard, headerBar, metricA, metricB, ctaOrb);
      root.add(isoGroup);
      animatedParts.push(isoGroup, ctaOrb, midCard);
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.round(entry.contentRect.width), 200);
      const h = Math.max(Math.round(entry.contentRect.height), 180);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const timer = new THREE.Timer();
    timer.connect(document);
    let visible = false;
    let hoverBlend = 0;

    const animate = () => {
      if (!visible) return;
      timer.update();
      const delta = Math.min(timer.getDelta(), 0.05);
      const elapsed = profile.reducedMotion ? 0 : timer.getElapsed();

      hoverBlend = THREE.MathUtils.damp(hoverBlend, hoveredRef.current ? 1 : 0, 5.5, delta);

      const targetX = (category === 'Brand' ? 0.22 : 0) + pointerRef.current.y * 0.25;
      const targetY =
        (category === 'Brand'
          ? Math.sin(elapsed * 0.55) * 0.45 - 0.35
          : profile.reducedMotion
            ? 0
            : elapsed * 0.22) +
        pointerRef.current.x * 0.35;
      root.rotation.x = THREE.MathUtils.damp(root.rotation.x, targetX, 5, delta);
      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, targetY, 5, delta);
      root.scale.setScalar(1 + hoverBlend * 0.06);

      if (!profile.reducedMotion) {
        if (category === 'Brand' && animatedParts.length >= 3) {
          animatedParts[0].rotation.z = elapsed * (0.25 + hoverBlend * 0.45);
          animatedParts[1].rotation.y = -elapsed * (0.5 + hoverBlend * 0.65);
          animatedParts[2].rotation.x = elapsed * 0.4;
          animatedParts[2].rotation.y = elapsed * 0.55;
        } else if (category === 'Creative' && animatedParts.length >= 2) {
          animatedParts[0].rotation.x = elapsed * (0.35 + hoverBlend * 0.45);
          animatedParts[0].rotation.y = elapsed * (0.45 + hoverBlend * 0.5);
          animatedParts[1].rotation.y = -elapsed * (0.4 + hoverBlend * 0.55);
        } else if (category === 'Digital' && animatedParts.length >= 3) {
          animatedParts[1].position.y = -0.32 + Math.sin(elapsed * 2.2) * 0.08 + hoverBlend * 0.08;
          animatedParts[2].position.z = 0.08 + hoverBlend * 0.2;
        }
      }

      renderer.render(scene, camera);
    };

    const syncLoop = () => {
      if (visible && !document.hidden) {
        renderer.setAnimationLoop(animate);
      } else {
        renderer.setAnimationLoop(null);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        syncLoop();
      },
      { threshold: 0.02 },
    );
    observer.observe(container);
    document.addEventListener('visibilitychange', syncLoop);

    // Initial static frame so card is never blank on paint
    renderer.render(scene, camera);

    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncLoop);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      envMap.dispose();
      brushedMap?.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [category, profile.dpr, profile.reducedMotion, profile.webglSupported]);

  if (!profile.webglSupported) return null;

  return <div ref={containerRef} className="work-card__canvas" aria-hidden="true" />;
}
