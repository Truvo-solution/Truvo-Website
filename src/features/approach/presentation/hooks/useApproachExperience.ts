'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { APPROACH_STAGES } from '@/features/approach/presentation/stages';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { useQualityProfile } from '@/shared/hooks/useQualityProfile';

gsap.registerPlugin(ScrollTrigger);

export function useApproachExperience() {
  const sectionRef = useRef<HTMLElement>(null);
  const mobileStageRefs = useRef<Array<HTMLElement | null>>([null, null, null, null]);
  const progressRef = useRef<number>(0);
  const hoveredStepRef = useRef<number | null>(null);
  const ignoreVelocityUntilRef = useRef<number>(0);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  const profile = useQualityProfile();
  const isDesktop = useMediaQuery('(min-width: 1024px)', true);
  const isMobileImmersive = useMediaQuery('(max-width: 800px)');
  const [shouldLoad3D, setShouldLoad3D] = useState(false);
  const [selectedStage, setActiveStage] = useState<number | null>(null);
  const [manualMobileStage, setManualMobileStage] = useState<number | null>(null);

  // Desktop (>= 1024px) keeps exact sticky full-frame layout; Tablet (801-1023px) keeps simplified framed layout;
  // Mobile (<= 800px) uses the immersive full-section 3D background with real touch-scroll progression!
  const simplified = !isDesktop || profile.reducedMotion;
  const activeStage = selectedStage ?? (simplified ? APPROACH_STAGES.length - 1 : 0);

  // Pre-warm lazy 3D chunk well before entering the section (1200px margin) so it is never blank on arrival
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || shouldLoad3D) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShouldLoad3D(true);
          io.disconnect();
        }
      },
      { rootMargin: '1200px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldLoad3D]);

  // Refresh ScrollTrigger cleanly after lazy 3D canvas mounts
  const handleSceneReady = useCallback(() => {
    window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  }, []);

  // ScrollTrigger configuration:
  // - Desktop (>= 1024px): unchanged sticky-runway scrub
  // - Mobile (<= 800px): real non-pinned touch-scroll scrub driving the full-section 3D background & stage transitions
  // - Tablet (801-1023px) / reduced-motion: static complete reveal
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (profile.reducedMotion || (!isDesktop && !isMobileImmersive)) {
      progressRef.current = 1;
      scrollTriggerRef.current = null;
      return;
    }

    const mm = gsap.matchMedia();

    // DESKTOP (>= 1024px) — preserved verbatim
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: 'top 82px',
        end: 'bottom bottom',
        scrub: 0.6,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progressRef.current = self.progress;
        },
      });
      scrollTriggerRef.current = trigger;
      progressRef.current = trigger.progress;

      return () => {
        trigger.kill();
        scrollTriggerRef.current = null;
      };
    });

    // MOBILE (<= 800px) — live non-pinned scroll-driven 3D progression + reversible stage choreography
    mm.add('(max-width: 800px) and (prefers-reduced-motion: no-preference)', () => {
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: 'top 28%',
        end: 'bottom 92%',
        scrub: 0.45,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progressRef.current = self.progress;
          // Clear explicit tap lock once user manually scrolls after programmatic jump completes
          if (
            performance.now() > ignoreVelocityUntilRef.current &&
            Math.abs(self.getVelocity()) > 120
          ) {
            hoveredStepRef.current = null;
            setManualMobileStage(null);
          }
        },
      });
      scrollTriggerRef.current = trigger;
      progressRef.current = trigger.progress;

      // Subtle reversible entrance animation for the 4 foreground stage blocks on touch scroll
      const stageCards = gsap.utils.toArray<HTMLElement>('.approach-mobile-stage', section);
      stageCards.forEach((card) => {
        gsap.fromTo(
          card,
          { y: 24, opacity: 0.42 },
          {
            y: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              end: 'top 58%',
              scrub: 0.45,
              invalidateOnRefresh: true,
            },
          },
        );
      });

      const onOrientationChange = () => {
        window.setTimeout(() => ScrollTrigger.refresh(), 220);
      };
      window.addEventListener('orientationchange', onOrientationChange);

      return () => {
        window.removeEventListener('orientationchange', onOrientationChange);
        trigger.kill();
        scrollTriggerRef.current = null;
      };
    });

    return () => {
      mm.revert();
    };
  }, [isDesktop, isMobileImmersive, profile.reducedMotion]);

  const scrollToStage = (stageIndex: number) => {
    const stage = APPROACH_STAGES[stageIndex];
    if (!stage) return;

    if (isMobileImmersive) {
      ignoreVelocityUntilRef.current = performance.now() + 950;
      hoveredStepRef.current = stageIndex;
      setManualMobileStage(stageIndex);
      setActiveStage(stageIndex);
      const cardEl = mobileStageRefs.current[stageIndex];
      if (cardEl) {
        const top = Math.max(0, cardEl.getBoundingClientRect().top + window.scrollY - 120);
        window.scrollTo({ top, behavior: profile.reducedMotion ? 'auto' : 'smooth' });
      }
      return;
    }

    if (simplified) {
      hoveredStepRef.current = stageIndex;
      setActiveStage(stageIndex);
      return;
    }

    const trigger = scrollTriggerRef.current;
    if (!trigger) return;
    const targetY = trigger.start + (trigger.end - trigger.start) * stage.targetProgress;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  const displayedMobileStage = manualMobileStage ?? activeStage;

  return {
    sectionRef,
    mobileStageRefs,
    progressRef,
    hoveredStepRef,
    profile,
    isMobileImmersive,
    shouldLoad3D,
    activeStage,
    simplified,
    handleSceneReady,
    setActiveStage,
    scrollToStage,
    displayedMobileStage,
  };
}
