'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
export function useAboutAnimation() {
  const sectionRef = useRef<HTMLElement>(null);
  const ghostTextRef = useRef<HTMLDivElement>(null);
  const [activePrinciple, setActivePrinciple] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Slow-moving background ghost typography parallax
      if (ghostTextRef.current) {
        gsap.fromTo(
          ghostTextRef.current,
          { xPercent: -6, yPercent: 18 },
          {
            xPercent: 8,
            yPercent: -18,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
              invalidateOnRefresh: true,
            },
          },
        );
      }

      // Progressive Truvo Orange highlights across key phrases in the statement
      const highlights = gsap.utils.toArray<HTMLElement>('.about-highlight', section);
      highlights.forEach((el, idx) => {
        gsap.fromTo(
          el,
          { backgroundSize: '0% 100%', color: '#555555' },
          {
            backgroundSize: '100% 100%',
            color: '#FA3002',
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: `top+=${idx * 14}% 72%`,
              end: `top+=${idx * 14 + 20}% 42%`,
              scrub: 0.5,
              invalidateOnRefresh: true,
            },
          },
        );
      });

      // Layered 3D entrance + focus tracking + sticky stack depth for the 4 principles
      const cards = gsap.utils.toArray<HTMLElement>('.principle-story-item', section);
      cards.forEach((card, idx) => {
        gsap.fromTo(
          card,
          { y: 44, rotateX: 8, opacity: 0.35, transformPerspective: 1000 },
          {
            y: 0,
            rotateX: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              start: 'top 88%',
              end: 'top 46%',
              scrub: 0.5,
              invalidateOnRefresh: true,
              onEnter: () => setActivePrinciple(idx),
              onEnterBack: () => setActivePrinciple(idx),
            },
          },
        );

        const nextCard = cards[idx + 1];
        if (nextCard) {
          gsap.fromTo(
            card,
            { scale: 1 },
            {
              scale: 0.95 - (cards.length - 2 - idx) * 0.012,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: nextCard,
                start: 'top 80%',
                end: 'top 28%',
                scrub: 0.5,
                invalidateOnRefresh: true,
              },
            },
          );
        }
      });
    });

    return () => mm.revert();
  }, []);

  return { sectionRef, ghostTextRef, activePrinciple };
}
