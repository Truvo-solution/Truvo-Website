'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { workAppearance } from '@/features/work/presentation/appearance';
import type { WorkConcept } from '@/features/work/domain/work';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';

const WorkConceptCanvas = dynamic(
  () =>
    import('@/features/work/presentation/scenes/WorkConceptCanvas').then(
      (module) => module.WorkConceptCanvas,
    ),
  { ssr: false },
);

type WorkCardProps = { item: WorkConcept };

export function WorkCard({ item }: WorkCardProps) {
  const { icon: Icon, art } = workAppearance[item.category];
  const [hovered, setHovered] = useState(false);
  const [shouldLoadCanvas, setShouldLoadCanvas] = useState(false);
  const artRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = artRef.current;
    if (!el || shouldLoadCanvas || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShouldLoadCanvas(true);
          io.disconnect();
        }
      },
      { rootMargin: '350px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldLoadCanvas]);

  return (
    <article
      className="work-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div ref={artRef} className={`work-card__art ${art}`}>
        {/* Fallback CSS art remains beneath WebGL canvas for non-WebGL environments */}
        <div className="work-card__art-shape work-card__art-shape--one" aria-hidden="true" />
        <div className="work-card__art-shape work-card__art-shape--two" aria-hidden="true" />
        <div className="work-card__art-shape work-card__art-shape--three" aria-hidden="true" />
        {shouldLoadCanvas && <WorkConceptCanvas category={item.category} hovered={hovered} />}
        <div className="work-card__art-label">N / LAB · 3D</div>
        <div className="work-card__art-stamp" aria-hidden="true">
          <Icon size={24} strokeWidth={1.4} />
        </div>
        <span className="work-card__art-index">
          {item.category.toUpperCase()} / 0
          {item.category === 'Brand' ? '1' : item.category === 'Creative' ? '2' : '3'}
        </span>
      </div>
      <div className="work-card__copy">
        <p className="eyebrow eyebrow--dark">{item.eyebrow}</p>
        <div className="work-card__title-row">
          <h3>{item.title}</h3>
          <BookACallLink
            variant="sendEnquiry"
            size="sm"
            href="#contact"
            ariaLabel={`Enquire about ${item.title}`}
            onNavigateHash={scrollToSectionHash}
          />
        </div>
        <p>{item.description}</p>
      </div>
    </article>
  );
}
