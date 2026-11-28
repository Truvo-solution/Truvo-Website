import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SectionHeading } from './SectionHeading';
import type { ApproachStageSpec } from '@/features/approach/stages';
import { useQualityProfile } from '@/lib/qualityProfile';

gsap.registerPlugin(ScrollTrigger);

/** Ignore scroll-velocity driven stage changes for `ms` after a manual stage selection. */
function suppressVelocity(untilRef: { current: number }, ms: number) {
  untilRef.current = performance.now() + ms;
}

const ApproachGrowthExperience3D = lazy(() => import('./three/ApproachGrowthExperience3D'));

export interface ApproachSectionProps {
  stages: ApproachStageSpec[];
}

export function ApproachSection({ stages }: ApproachSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const mobileStageRefs = useRef<Array<HTMLElement | null>>([null, null, null, null]);
  const progressRef = useRef<number>(0);
  const hoveredStepRef = useRef<number | null>(null);
  const ignoreVelocityUntilRef = useRef<number>(0);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  const profile = useQualityProfile();
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );
  const [isMobileImmersive, setIsMobileImmersive] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 800px)').matches : false,
  );
  const [shouldLoad3D, setShouldLoad3D] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const [manualMobileStage, setManualMobileStage] = useState<number | null>(null);

  // Desktop (>= 1024px) keeps exact sticky full-frame layout; Tablet (801-1023px) keeps simplified framed layout;
  // Mobile (<= 800px) uses the immersive full-section 3D background with real touch-scroll progression!
  const simplified = !isDesktop || profile.reducedMotion;

  // Static mode (reduced motion or tablet) shows the completed journey. Adjust state during
  // render when the mode is entered instead of calling setState inside an effect.
  const isStaticMode = profile.reducedMotion || (!isDesktop && !isMobileImmersive);
  const [staticModeApplied, setStaticModeApplied] = useState(false);
  if (isStaticMode !== staticModeApplied) {
    setStaticModeApplied(isStaticMode);
    if (isStaticMode) setActiveStage(stages.length - 1);
  }

  useEffect(() => {
    const desktopMq = window.matchMedia('(min-width: 1024px)');
    const mobileMq = window.matchMedia('(max-width: 800px)');
    const update = () => {
      setIsDesktop(desktopMq.matches);
      setIsMobileImmersive(mobileMq.matches);
    };
    desktopMq.addEventListener('change', update);
    mobileMq.addEventListener('change', update);
    return () => {
      desktopMq.removeEventListener('change', update);
      mobileMq.removeEventListener('change', update);
    };
  }, []);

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

    if (isStaticMode) {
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
  }, [isDesktop, isMobileImmersive, isStaticMode]);

  const scrollToStage = (stageIndex: number) => {
    const stage = stages[stageIndex];
    if (!stage) return;

    if (isMobileImmersive) {
      suppressVelocity(ignoreVelocityUntilRef, 950);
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

  // MOBILE-ONLY IMMERSIVE FULL-SECTION 3D BACKGROUND COMPOSITION (<= 800px)
  if (isMobileImmersive) {
    return (
      <section
        ref={sectionRef}
        className="approach-section approach-section--mobile-immersive section-dark"
        id="approach"
      >
        {/* Z-INDEX 1 & 2: Sticky full-viewport 3D background spanning the entire OUR APPROACH section */}
        <div className="approach-mobile-bg-sticky" aria-hidden="true">
          {shouldLoad3D ? (
            <Suspense fallback={<div className="approach-growth-module__fallback" />}>
              <ApproachGrowthExperience3D
                stages={stages}
                progressRef={progressRef}
                hoveredStepRef={hoveredStepRef}
                simplified={false}
                mobileBackground
                onStageChange={setActiveStage}
                onSceneReady={handleSceneReady}
              />
            </Suspense>
          ) : (
            <div className="approach-growth-module__fallback" />
          )}
          <div className="approach-mobile-bg-overlay" />
        </div>

        {/* Z-INDEX 3 & 4: Foreground OUR APPROACH copy + interactive 4 stages above the live 3D graph */}
        <div className="container approach-mobile-foreground">
          <div className="approach-mobile-header">
            <SectionHeading
              eyebrow="OUR APPROACH"
              title="A clear path from ambition to action."
              description="Good work comes from a good process. We make the moving parts visible, so everyone knows what we're solving and what happens next."
              light
            />
          </div>

          <div className="approach-mobile-controls" role="group" aria-label="Process stages">
            {stages.map((stage, idx) => {
              const isActive = displayedMobileStage === idx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  className={`approach-chapter approach-mobile-pill ${isActive ? 'approach-chapter--active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => scrollToStage(idx)}
                >
                  <span>{stage.number}</span>
                  {stage.title.toUpperCase()}
                </button>
              );
            })}
          </div>

          <div className="approach-mobile-stages">
            {stages.map((stage, idx) => {
              const isActive = displayedMobileStage === idx;
              return (
                <article
                  key={stage.id}
                  ref={(el) => {
                    mobileStageRefs.current[idx] = el;
                  }}
                  className={`approach-mobile-stage ${isActive ? 'approach-mobile-stage--active' : ''}`}
                >
                  <div className="approach-mobile-stage__eyebrow">
                    <span className="approach-mobile-stage__dot" aria-hidden="true" />
                    <span>
                      {stage.number} — {stage.title.toUpperCase()}
                    </span>
                  </div>
                  <h3>{stage.title}</h3>
                  <p>{stage.subtitle}</p>
                </article>
              );
            })}
          </div>

          <div className="approach-bottom approach-bottom--mobile">
            <span>SHARED DIRECTION</span>
            <span>VISIBLE PROGRESS</span>
            <span>CONTINUOUS LEARNING</span>
          </div>
        </div>
      </section>
    );
  }

  // DESKTOP (>= 1024px) & TABLET (801px–1023px) — COMPLETELY UNCHANGED
  return (
    <section
      ref={sectionRef}
      className={`approach-section section-dark ${simplified ? 'section-pad' : 'approach-section--pinned'}`}
      id="approach"
    >
      <div className="approach-pin-stage">
        <div className="container approach-pin-inner approach-pin-inner--expanded">
          {/* Integrated Section Header + 4-Stage Trajectory Navigation Rail */}
          <div className="approach-header-bar">
            <SectionHeading
              eyebrow="OUR APPROACH"
              title="A clear path from ambition to action."
              light
            />
            <div className="approach-header-bar__right">
              <p className="approach-header-bar__copy">
                Good work comes from a good process. We make the moving parts visible, so everyone
                knows what we're solving and what happens next.
              </p>
              <div className="approach-chapters" role="group" aria-label="Process stages">
                {stages.map((stage, idx) => (
                  <button
                    key={stage.id}
                    type="button"
                    className={`approach-chapter ${activeStage === idx ? 'approach-chapter--active' : ''}`}
                    aria-pressed={activeStage === idx}
                    onMouseEnter={() => {
                      hoveredStepRef.current = idx;
                    }}
                    onMouseLeave={() => {
                      hoveredStepRef.current = null;
                    }}
                    onFocus={() => {
                      hoveredStepRef.current = idx;
                    }}
                    onBlur={() => {
                      hoveredStepRef.current = null;
                    }}
                    onClick={() => scrollToStage(idx)}
                  >
                    <span>{stage.number}</span>
                    {stage.title}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Expanded Full-Section 3D Organic Growth Trajectory Visual Engine */}
          <div className="approach-stage-full">
            {shouldLoad3D ? (
              <Suspense
                fallback={
                  <div
                    className="approach-growth-skeleton approach-growth-skeleton--expanded"
                    aria-live="polite"
                  >
                    <span>Loading 3D process trajectory…</span>
                  </div>
                }
              >
                <ApproachGrowthExperience3D
                  stages={stages}
                  progressRef={progressRef}
                  hoveredStepRef={hoveredStepRef}
                  simplified={simplified}
                  onStageChange={setActiveStage}
                  onSelectStage={scrollToStage}
                  onSceneReady={handleSceneReady}
                />
              </Suspense>
            ) : (
              <div
                className="approach-growth-skeleton approach-growth-skeleton--expanded"
                aria-hidden="true"
              >
                <span>Preparing 3D process trajectory…</span>
              </div>
            )}
          </div>

          <div className="approach-bottom">
            <span>SHARED DIRECTION</span>
            <span>VISIBLE PROGRESS</span>
            <span>CONTINUOUS LEARNING</span>
          </div>
        </div>
      </div>
    </section>
  );
}
