import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Sparkles } from 'lucide-react';
import { SectionHeading } from './SectionHeading';
import { WorkCard } from './WorkCard';
import type { WorkConcept } from '@/content/schemas';

gsap.registerPlugin(ScrollTrigger);

type WorkFilter = 'All' | WorkConcept['category'];
const CATEGORY_ORDER: WorkConcept['category'][] = ['Brand', 'Creative', 'Digital'];
const pad = (n: number) => String(n).padStart(2, '0');

export interface WorkSectionProps {
  workConcepts: WorkConcept[];
}

export function WorkSection({ workConcepts }: WorkSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);

  const [workFilter, setWorkFilter] = useState<WorkFilter>('All');
  const [activeCardIdx, setActiveCardIdx] = useState(0);

  // Only offer filters for categories that have approved concepts.
  const filters = useMemo<WorkFilter[]>(
    () => ['All', ...CATEGORY_ORDER.filter((c) => workConcepts.some((w) => w.category === c))],
    [workConcepts],
  );

  const visibleWork = useMemo(
    () =>
      workFilter === 'All'
        ? workConcepts
        : workConcepts.filter((item) => item.category === workFilter),
    [workFilter, workConcepts],
  );

  // Non-pinning GSAP ScrollTrigger scrub paired with native CSS sticky runway (zero pin-spacer conflicts)
  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    if (workFilter !== 'All') {
      gsap.set(track, { clearProps: 'transform' });
      if (progressBarRef.current) progressBarRef.current.style.transform = 'scaleX(1)';
      const t = window.setTimeout(() => ScrollTrigger.refresh(), 50);
      return () => window.clearTimeout(t);
    }

    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('.work-slide', track);

      const getTravel = () => {
        const containerW = track.parentElement?.clientWidth ?? window.innerWidth;
        return Math.max(0, track.scrollWidth - containerW);
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 82px',
          end: 'bottom bottom',
          scrub: 0.65,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${self.progress.toFixed(4)})`;
            }
            const idx = Math.min(cards.length - 1, Math.round(self.progress * (cards.length - 1)));
            setActiveCardIdx(idx);

            // Subtle 3D perspective depth across slides
            cards.forEach((card, i) => {
              const targetCenter = cards.length > 1 ? i / (cards.length - 1) : 0;
              const dist = Math.abs(self.progress - targetCenter);
              const focus = Math.max(0, 1 - dist * 1.35);
              card.style.transform = `perspective(1200px) scale(${(0.95 + focus * 0.05).toFixed(3)}) rotateY(${((targetCenter - self.progress) * 6).toFixed(2)}deg)`;
              // Dimming floor keeps the visible neighbour card above WCAG AA contrast.
              card.style.opacity = (0.95 + focus * 0.05).toFixed(3);
            });
          },
        },
      });

      tl.to(track, {
        x: () => -getTravel(),
        ease: 'none',
      });

      return () => {
        cards.forEach((c) => {
          c.style.transform = '';
          c.style.opacity = '';
        });
      };
    });

    // Mobile & tablet smooth reversible scroll entrance for Work cards
    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('.work-slide', track);
      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { y: 28, opacity: 0.35 },
          {
            y: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              end: 'top 56%',
              scrub: 0.45,
              invalidateOnRefresh: true,
            },
          },
        );
      });
    });

    return () => mm.revert();
  }, [workFilter]);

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
                    onClick={() => {
                      setWorkFilter(filter);
                      setActiveCardIdx(0);
                    }}
                  >
                    {filter}
                  </button>
                ))}
              </div>
              {workFilter === 'All' && (
                <div className="work-rail-meta" aria-hidden="true">
                  <span>
                    {pad(activeCardIdx + 1)} / {pad(workConcepts.length)}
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
                  <WorkCard item={item} index={workConcepts.indexOf(item)} />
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
