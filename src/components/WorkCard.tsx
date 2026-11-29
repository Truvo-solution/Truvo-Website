import { useState } from 'react';
import type { WorkConcept } from '@/content/schemas';
import { ICONS } from '@/shared/icons';
import { BookACallLink } from './BookACallLink';
import { scrollToSectionHash } from '@/shared/lib/scroll';
import { WorkConceptCanvas } from './three/WorkConceptCanvas';

type WorkCardProps = { item: WorkConcept; index: number };

export function WorkCard({ item, index }: WorkCardProps) {
  const Icon = ICONS[item.icon];
  const [hovered, setHovered] = useState(false);

  return (
    <article
      className="work-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className={`work-card__art ${item.art}`}>
        {/* Fallback CSS art remains beneath WebGL canvas for non-WebGL environments */}
        <div className="work-card__art-shape work-card__art-shape--one" aria-hidden="true" />
        <div className="work-card__art-shape work-card__art-shape--two" aria-hidden="true" />
        <div className="work-card__art-shape work-card__art-shape--three" aria-hidden="true" />
        <WorkConceptCanvas category={item.category} hovered={hovered} />
        <div className="work-card__art-label">TRUVO · 3D CONCEPT</div>
        <div className="work-card__art-stamp" aria-hidden="true">
          <Icon size={24} strokeWidth={1.4} />
        </div>
        <span className="work-card__art-index">
          {item.category.toUpperCase()} / {String(index + 1).padStart(2, '0')}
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
            ariaLabel={`Send enquiry about ${item.title}`}
            onNavigateHash={scrollToSectionHash}
          />
        </div>
        <p>{item.description}</p>
      </div>
    </article>
  );
}
