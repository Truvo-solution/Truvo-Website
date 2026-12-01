'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function useFaqAnimation() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('.faq-intro-reveal', {
          y: 24,
          opacity: 0,
          duration: 0.72,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.faq-left',
            start: 'top 84%',
            once: true,
          },
        });

        gsap.from('.faq-deck-card', {
          y: 28,
          opacity: 0,
          scale: 0.94,
          duration: 0.75,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'opacity,scale',
          scrollTrigger: {
            trigger: '.faq-visual-deck',
            start: 'top 86%',
            once: true,
          },
        });

        gsap.from('.faq-item', {
          y: 22,
          opacity: 0,
          duration: 0.62,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.faq-list',
            start: 'top 84%',
            once: true,
          },
        });

        gsap.from('.faq-bottom-banner', {
          y: 26,
          opacity: 0,
          duration: 0.72,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.faq-bottom-banner',
            start: 'top 90%',
            once: true,
          },
        });
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return { sectionRef };
}
