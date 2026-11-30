'use client';

import { lazy, Suspense } from 'react';

import { SectionHeading } from '@/shared/ui/SectionHeading';
import { APPROACH_STAGES } from '@/features/approach/presentation/stages';
import { useApproachExperience } from '@/features/approach/presentation/hooks/useApproachExperience';

const ApproachGrowthExperience3D = lazy(
  () => import('@/features/approach/presentation/scenes/ApproachGrowthExperience3D'),
);

export function ApproachSection() {
  const {
    sectionRef,
    mobileStageRefs,
    progressRef,
    hoveredStepRef,
    isMobileImmersive,
    shouldLoad3D,
    activeStage,
    simplified,
    handleSceneReady,
    setActiveStage,
    scrollToStage,
    displayedMobileStage,
  } = useApproachExperience();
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
            {APPROACH_STAGES.map((stage, idx) => {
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
            {APPROACH_STAGES.map((stage, idx) => {
              const isActive = displayedMobileStage === idx;
              return (
                <article
                  key={stage.id}
                  ref={(el) => {
                    mobileStageRefs.current[idx] = el;
                  }}
                  className={`approach-mobile-stage ${isActive ? 'approach-mobile-stage--active' : ''}`}
                  onClick={() => scrollToStage(idx)}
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
                {APPROACH_STAGES.map((stage, idx) => (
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
