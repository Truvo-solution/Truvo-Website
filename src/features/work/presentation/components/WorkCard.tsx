'use client';
import { workAppearance } from '@/features/work/presentation/appearance';

import { useState } from 'react';
import type { WorkConcept } from '@/features/work/domain/work';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';
import { WorkConceptCanvas } from '@/features/work/presentation/scenes/WorkConceptCanvas';

type WorkCardProps = { item: WorkConcept };

export function WorkCard({ item }: WorkCardProps) {
  const { icon: Icon, art } = workAppearance[item.category];
  const [hovered, setHovered] = useState(false);

  return (
    <article
      className="work-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className={`work-card__art ${art}`}>
        {/* Fallback CSS art remains beneath WebGL canvas for non-WebGL environments */}
        <div className="work-card__art-shape work-card__art-shape--one" aria-hidden="true" />
        <div className="work-card__art-shape work-card__art-shape--two" aria-hidden="true" />
        <div className="work-card__art-shape work-card__art-shape--three" aria-hidden="true" />
        <WorkConceptCanvas category={item.category} hovered={hovered} />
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
