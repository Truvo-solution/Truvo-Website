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

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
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
            },
          },
        );
      }

      // Progressive Nexus Orange highlights across key phrases in the sticky left statement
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
              start: `top+=${idx * 16}% 68%`,
              end: `top+=${idx * 16 + 22}% 38%`,
              scrub: 0.5,
            },
          },
        );
      });

      // Layered 3D entrance + focus tracking for the 4 principles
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
              onEnter: () => setActivePrinciple(idx),
              onEnterBack: () => setActivePrinciple(idx),
            },
          },
        );
      });
    });

    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('.principle-story-item', section);
      cards.forEach((card) => {
        gsap.from(card, {
          y: 26,
          opacity: 0,
          duration: 0.6,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: card, start: 'top 86%', once: true },
        });
      });
    });

    return () => mm.revert();
  }, []);

  return { sectionRef, ghostTextRef, activePrinciple };
}
