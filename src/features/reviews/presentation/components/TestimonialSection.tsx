'use client';

import { useState, type CSSProperties } from 'react';
import { cn } from '@/shared/lib/cn';
import type { Testimonial } from '@/features/reviews/domain/testimonials';
import styles from './TestimonialSection.module.css';

export interface TestimonialSectionProps {
  testimonials: Testimonial[];
  className?: string;
}

type CardTone = 'black' | 'white';

interface PinnedNoteStyle {
  rotate: string;
  offsetY: string;
  minHeight: string;
  tabletRotate: string;
  tabletOffsetY: string;
  mobileRotate: string;
}

const PINNED_NOTE_LAYOUTS: readonly PinnedNoteStyle[] = [
  {
    rotate: '-1.6deg',
    offsetY: '0px',
    minHeight: '258px',
    tabletRotate: '-1.1deg',
    tabletOffsetY: '0px',
    mobileRotate: '-0.8deg',
  },
  {
    rotate: '1.3deg',
    offsetY: '18px',
    minHeight: '236px',
    tabletRotate: '1deg',
    tabletOffsetY: '12px',
    mobileRotate: '0.7deg',
  },
  {
    rotate: '-1.1deg',
    offsetY: '6px',
    minHeight: '250px',
    tabletRotate: '-0.9deg',
    tabletOffsetY: '0px',
    mobileRotate: '-0.6deg',
  },
  {
    rotate: '1.5deg',
    offsetY: '-6px',
    minHeight: '240px',
    tabletRotate: '1.1deg',
    tabletOffsetY: '12px',
    mobileRotate: '0.8deg',
  },
  {
    rotate: '-1.4deg',
    offsetY: '14px',
    minHeight: '256px',
    tabletRotate: '-1deg',
    tabletOffsetY: '0px',
    mobileRotate: '-0.7deg',
  },
  {
    rotate: '1.1deg',
    offsetY: '-4px',
    minHeight: '238px',
    tabletRotate: '0.9deg',
    tabletOffsetY: '12px',
    mobileRotate: '0.6deg',
  },
];

function getCardTone(index: number): CardTone {
  return index % 2 === 0 ? 'black' : 'white';
}

function isValidImageUrl(url?: string): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/');
}

function deriveInitials(testimonial: Testimonial): string {
  if (testimonial.initials.trim().length > 0) {
    return testimonial.initials.trim().slice(0, 2).toUpperCase();
  }
  const parts = testimonial.name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'TR').toUpperCase();
}

interface TestimonialAvatarProps {
  testimonial: Testimonial;
  tone: CardTone;
}

function TestimonialAvatar({ testimonial, tone }: TestimonialAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  // Only render a client photograph when explicitly approved with permissionGranted = true
  const canRenderPhoto =
    testimonial.status === 'approved' &&
    testimonial.permissionGranted === true &&
    isValidImageUrl(testimonial.image) &&
    !imgFailed;

  const avatarToneClass = tone === 'black' ? styles.avatarBlack : styles.avatarWhite;

  if (canRenderPhoto) {
    const altText = [testimonial.name, testimonial.role, testimonial.company]
      .filter((v) => v && v.trim().length > 0)
      .join(', ');

    return (
      <span className={cn(styles.avatar, avatarToneClass)}>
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
    <span className={cn(styles.avatar, avatarToneClass)} aria-hidden="true">
      {deriveInitials(testimonial)}
    </span>
  );
}

export function TestimonialSection({ testimonials, className }: TestimonialSectionProps) {
  if (testimonials.length === 0) return null;

  return (
    <div className={cn(styles.grid, className)} role="list" aria-label="Client reviews">
      {testimonials.map((item, index) => {
        const tone = getCardTone(index);
        const noteLayout = PINNED_NOTE_LAYOUTS[index % PINNED_NOTE_LAYOUTS.length];
        const attributionLine = [item.role, item.company ?? '']
          .map((v) => v.trim())
          .filter(Boolean)
          .join(' · ');
        const locationText = item.location?.trim();

        const cardStyle = {
          '--card-rotate': noteLayout.rotate,
          '--card-offset-y': noteLayout.offsetY,
          '--card-min-height': noteLayout.minHeight,
          '--card-tablet-rotate': noteLayout.tabletRotate,
          '--card-tablet-offset-y': noteLayout.tabletOffsetY,
          '--card-mobile-rotate': noteLayout.mobileRotate,
        } as CSSProperties;

        return (
          <article
            key={item.id}
            role="listitem"
            style={cardStyle}
            className={cn(styles.card, tone === 'black' ? styles.cardBlack : styles.cardWhite)}
          >
            <div className={styles.dots} aria-hidden="true">
              <span className={cn(styles.dot, styles.dotTopLeft)} />
              <span className={cn(styles.dot, styles.dotTopRight)} />
              <span className={cn(styles.dot, styles.dotBottomLeft)} />
              <span className={cn(styles.dot, styles.dotBottomRight)} />
            </div>

            <blockquote className={styles.quote}>
              <p>“{item.quote}”</p>
            </blockquote>

            <footer className={styles.author}>
              <TestimonialAvatar testimonial={item} tone={tone} />
              <div className={styles.meta}>
                <cite className={styles.name}>{item.name}</cite>
                {attributionLine && <span className={styles.role}>{attributionLine}</span>}
                {locationText && <span className={styles.location}>{locationText}</span>}
              </div>
            </footer>
          </article>
        );
      })}
    </div>
  );
}

export default TestimonialSection;
