'use client';
import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { PublicProject } from '@/features/work/domain/project';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';

export function WorkCard({ item }: { item: PublicProject }) {
  const [imageIndex, setImageIndex] = useState(0);
  const image = item.images[imageIndex] || item.images[0];
  return (
    <article className="work-card" id={`project-${item.slug}`}>
      <div className="work-card__art project-card-image">
        <Image
          src={image.url}
          alt={image.alt}
          fill
          sizes="(max-width: 1023px) 90vw, 60vw"
          referrerPolicy="no-referrer"
          unoptimized
        />
        {item.images.length > 1 && (
          <div className="project-image-controls" aria-label={`Images for ${item.title}`}>
            {item.images.map((entry, index) => (
              <button
                key={entry.url + index}
                type="button"
                aria-pressed={imageIndex === index}
                aria-label={`View image ${index + 1} of ${item.title}`}
                onClick={() => setImageIndex(index)}
              >
                {index + 1}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="work-card__copy">
        <p className="eyebrow eyebrow--dark">{item.category}</p>
        <div className="work-card__title-row">
          <h3>
            {item.websiteUrl ? (
              <a href={item.websiteUrl} target="_blank" rel="noopener noreferrer">
                {item.title}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              <Link href={`/projects/${item.slug}`} prefetch={false}>
                {item.title}
              </Link>
            )}
          </h3>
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
