import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { Testimonial } from '@/content/schemas';

export interface TestimonialSectionProps {
  testimonials: Testimonial[];
  className?: string;
}

type CardSurface = 'orange' | 'dark' | 'light';

function getCardSurface(testimonial: Testimonial, index: number): CardSurface {
  if (testimonial.featured) return 'orange';
  if (index === 2 || index === 3) return 'light';
  return 'dark';
}

function getCardSlotClass(testimonial: Testimonial, index: number, total: number): string {
  if (total === 1) return 'testimonial-card--span-12';
  if (total === 2)
    return testimonial.featured ? 'testimonial-card--span-7' : 'testimonial-card--span-5';
  if (testimonial.featured && index === 0) return 'testimonial-card--span-6';
  if (total >= 3 && (index === 1 || index === 2)) return 'testimonial-card--span-3';
  return 'testimonial-card--span-4';
}

function isValidImageUrl(url?: string): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  // https or same-origin only: plain http would be blocked as mixed content.
  return trimmed.startsWith('https://') || (trimmed.startsWith('/') && !trimmed.startsWith('//'));
}

function deriveInitials(testimonial: Testimonial): string {
  if (testimonial.initials.trim().length > 0) {
    return testimonial.initials.trim().slice(0, 2).toUpperCase();
  }
  const parts = testimonial.name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || '?').toUpperCase();
}

interface TestimonialAvatarProps {
  testimonial: Testimonial;
  surface: CardSurface;
}

function TestimonialAvatar({ testimonial, surface }: TestimonialAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  // Only render a client photograph when explicitly approved with permissionGranted = true
  const canRenderPhoto =
    testimonial.status === 'approved' &&
    testimonial.permissionGranted === true &&
    isValidImageUrl(testimonial.image) &&
    !imgFailed;

  if (canRenderPhoto) {
    const altText = [testimonial.name, testimonial.role, testimonial.company]
      .filter((v) => v && v.trim().length > 0)
      .join(', ');

    return (
      <span className={cn('testimonial-avatar', `testimonial-avatar--${surface}`)}>
        <img
          src={testimonial.image}
          alt={altText}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        'testimonial-avatar testimonial-avatar--monogram',
        `testimonial-avatar--${surface}`,
      )}
      aria-hidden="true"
    >
      {deriveInitials(testimonial)}
    </span>
  );
}

export function TestimonialSection({ testimonials, className }: TestimonialSectionProps) {
  if (testimonials.length === 0) return null;

  return (
    <div className={cn('testimonial-grid', className)} role="list" aria-label="Client reviews">
      {testimonials.map((item, index) => {
        const surface = getCardSurface(item, index);
        const slotClass = getCardSlotClass(item, index, testimonials.length);
        const cardIndexLabel = String(index + 1).padStart(2, '0');
        const attributionLine = [item.role, item.company ?? '']
          .map((v) => v.trim())
          .filter(Boolean)
          .join(' · ');
        const locationText = item.location?.trim();

        return (
          <article
            key={item.id}
            role="listitem"
            className={cn(
              'testimonial-card',
              `testimonial-card--${surface}`,
              slotClass,
              item.featured && 'testimonial-card--featured',
            )}
          >
            <div className="testimonial-card__top">
              <span className="testimonial-card__quote-mark" aria-hidden="true">
                “
              </span>
              <span className="testimonial-card__index">{cardIndexLabel}</span>
            </div>

            <blockquote className="testimonial-card__quote">
              <p>“{item.quote}”</p>
            </blockquote>

            <footer className="testimonial-card__author">
              <TestimonialAvatar testimonial={item} surface={surface} />
              <div className="testimonial-card__meta">
                <cite className="testimonial-card__name">{item.name}</cite>
                {attributionLine && (
                  <span className="testimonial-card__role">{attributionLine}</span>
                )}
                {locationText && <span className="testimonial-card__location">{locationText}</span>}
              </div>
            </footer>
          </article>
        );
      })}
    </div>
  );
}

export default TestimonialSection;
