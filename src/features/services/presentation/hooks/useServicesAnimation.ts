'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
export function useServicesAnimation() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  // Starts false on server and client alike; a media-query initial value would break hydration.
  // Visitors who prefer reduced motion always see the heading through CSS.
  const [headingRevealed, setHeadingRevealed] = useState(false);

  // Subtle viewport entrance for the WHAT WE DO headline & supporting copy
  // without interfering with MarkerText's own IntersectionObserver stroke drawing.
  useEffect(() => {
    const el = headingRef.current;
    if (!el || headingRevealed) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setHeadingRevealed(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [headingRevealed]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('.service-stack-item', section);
      if (!cards.length) return;

      // Track overall progress through the stacked services
      ScrollTrigger.create({
        trigger: '.services-stack-column',
        start: 'top 60%',
        end: 'bottom 75%',
        scrub: true,
        onUpdate: (self) => {
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleY(${self.progress.toFixed(4)})`;
          }
          const idx = Math.min(cards.length - 1, Math.floor(self.progress * cards.length));
          setActiveIndex(idx);
        },
      });

      // Layered 3D depth stacking: each new card enters with 3D perspective while previous cards recede cleanly
      cards.forEach((card, i) => {
        gsap.fromTo(
          card,
          { rotateX: 6, y: 34, transformPerspective: 1100 },
          {
            rotateX: 0,
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              end: 'top 42%',
              scrub: 0.5,
            },
          },
        );

        const nextCard = cards[i + 1];
        if (nextCard) {
          // Start from an explicit brightness: tweening from `none` begins at 0 and blacks out the card.
          gsap.fromTo(
            card,
            { scale: 1, filter: 'brightness(1)' },
            {
              scale: 0.93 - (cards.length - 2 - i) * 0.015,
              filter: 'brightness(0.58)',
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: nextCard,
                start: 'top 78%',
                end: 'top 22%',
                scrub: 0.5,
              },
            },
          );
        }
      });
    });

    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('.service-stack-item', section);
      cards.forEach((card) => {
        gsap.from(card, {
          y: 28,
          opacity: 0,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: card,
            start: 'top 86%',
            once: true,
          },
        });
      });
    });

    return () => mm.revert();
  }, []);

  return { sectionRef, headingRef, progressBarRef, activeIndex, headingRevealed };
}
