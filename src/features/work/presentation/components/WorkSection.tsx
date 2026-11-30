'use client';
import { Sparkles } from 'lucide-react';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { WorkCard } from '@/features/work/presentation/components/WorkCard';
import { workConcepts } from '@/features/work/domain/work';
import { useWorkSection } from '@/features/work/presentation/hooks/useWorkSection';
export function WorkSection() {
  const {
    sectionRef,
    trackRef,
    progressBarRef,
    workFilter,
    activeCardIdx,
    visibleWork,
    selectFilter,
    filters,
  } = useWorkSection();

  return (
    <section
      ref={sectionRef}
      className={`work-section ${workFilter === 'All' ? 'work-section--scrolly' : 'section-pad'}`}
      id="work"
    >
      <div className={`work-pin-stage ${workFilter !== 'All' ? 'work-pin-stage--filtered' : ''}`}>
        <div className="container work-pin-inner">
          <div className="work-heading-row">
            <SectionHeading
              eyebrow="HOW WE THINK"
              title="Ideas with a point of view."
              description="Every brand needs a different answer. These illustrative 3D creative directions show how we bring strategic thinking to the visual world."
            />
            <div className="work-controls-right">
              <div className="work-filters" role="group" aria-label="Filter creative directions">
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
              {workFilter === 'All' && (
                <div className="work-rail-meta" aria-hidden="true">
                  <span>
                    0{activeCardIdx + 1} / 0{workConcepts.length}
                  </span>
                  <div className="work-rail-bar">
                    <span ref={progressBarRef} className="work-rail-bar__fill" />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className={`work-viewport ${workFilter !== 'All' ? 'work-viewport--filtered' : ''}`}>
            <div
              ref={trackRef}
              className={`work-track ${workFilter !== 'All' ? 'work-track--filtered' : ''}`}
            >
              {visibleWork.map((item, idx) => (
                <div
                  key={item.category}
                  className={`work-slide ${activeCardIdx === idx ? 'work-slide--active' : ''}`}
                >
                  <WorkCard item={item} />
                </div>
              ))}
            </div>
          </div>

          <p className="work-note">
            <Sparkles size={15} /> Interactive 3D concept studies for demonstration. Hover to
            inspect geometry; client case studies can be added when approved for publication.
          </p>
        </div>
      </div>
    </section>
  );
}
