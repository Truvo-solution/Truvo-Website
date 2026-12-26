'use client';
import type { CSSProperties } from 'react';
import { MAX_SCROLLED_PROJECTS } from '../appearance';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import type { PublicProject } from '@/features/work/domain/project';
import { WorkCard } from './WorkCard';
import { useWorkSection } from '@/features/work/presentation/hooks/useWorkSection';

export function WorkSectionView({
  projects,
  unavailable = false,
}: {
  projects: PublicProject[];
  unavailable?: boolean;
}) {
  const {
    sectionRef,
    trackRef,
    progressBarRef,
    workFilter,
    activeCardIdx,
    visibleWork,
    selectFilter,
    filters,
  } = useWorkSection(projects);
  const scrolly =
    workFilter === 'All' && projects.length > 1 && projects.length <= MAX_SCROLLED_PROJECTS;
  return (
    <section
      ref={sectionRef}
      className={`work-section ${scrolly ? 'work-section--scrolly' : 'section-pad'}`}
      id="work"
      style={{ '--work-count': projects.length } as CSSProperties}
    >
      <div className={`work-pin-stage ${!scrolly ? 'work-pin-stage--filtered' : ''}`}>
        <div className="container work-pin-inner">
          <div className="work-heading-row">
            <SectionHeading
              eyebrow="OUR WORK"
              title="Selected projects."
              description="Explore our published projects across brand, creative and digital work."
            />
            {projects.length > 0 && (
              <div className="work-controls-right">
                <div className="work-filters" role="group" aria-label="Filter projects">
                  {filters.map((filter) => (
                    <button
                      className={
                        workFilter === filter ? 'work-filter work-filter--active' : 'work-filter'
                      }
                      key={filter}
                      type="button"
                      aria-pressed={workFilter === filter}
                      onClick={() => selectFilter(filter)}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
                {scrolly && (
                  <div className="work-rail-meta" aria-hidden="true">
                    <span>
                      {String(activeCardIdx + 1).padStart(2, '0')} /{' '}
                      {String(projects.length).padStart(2, '0')}
                    </span>
                    <div className="work-rail-bar">
                      <span ref={progressBarRef} className="work-rail-bar__fill" />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          {!projects.length ? (
            <p role="status" className="work-note">
              {unavailable
                ? 'Projects are temporarily unavailable. Please try again later.'
                : 'New projects will appear here when they are published.'}
            </p>
          ) : (
            <div className={`work-viewport ${!scrolly ? 'work-viewport--filtered' : ''}`}>
              <div
                ref={trackRef}
                className={`work-track ${!scrolly ? 'work-track--filtered' : ''}`}
              >
                {visibleWork.map((item, index) => (
                  <div
                    key={item.id}
                    className={`work-slide ${activeCardIdx === index ? 'work-slide--active' : ''}`}
                  >
                    <WorkCard item={item} />
                  </div>
                ))}
              </div>
              {!visibleWork.length && (
                <p role="status">No published projects in this category yet.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
