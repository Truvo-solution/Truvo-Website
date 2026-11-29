import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { TiltSurface } from './TiltSurface';
import type { Principle } from '@/content/schemas';
import { ICONS } from '@/shared/icons';

gsap.registerPlugin(ScrollTrigger);

export interface AboutSectionProps {
  principles: Principle[];
}

export function AboutSection({ principles }: AboutSectionProps) {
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

      // Progressive TRUVO Orange highlights across key phrases in the sticky left statement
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
        // Fade completes while the card is still at the viewport's bottom edge, so text a
        // reader can stop on is always full contrast; the slide/tilt keeps its longer range.
        gsap.fromTo(
          card,
          { opacity: 0.35 },
          {
            opacity: 1,
            ease: 'none',
            scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 90%', scrub: 0.3 },
          },
        );
        gsap.fromTo(
          card,
          { y: 44, rotateX: 8, transformPerspective: 1000 },
          {
            y: 0,
            rotateX: 0,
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

  return (
    <section
      ref={sectionRef}
      className="about-section about-section--sticky section-pad"
      id="about"
    >
      <div ref={ghostTextRef} className="about-ghost-type" aria-hidden="true">
        TRUVO
      </div>

      <div className="container about-layout about-layout--sticky">
        <div className="about-heading about-heading--sticky">
          <div className="section-heading section-heading--left">
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />A LITTLE ABOUT US
            </p>
            <h2>Built around the bigger picture.</h2>
            <p className="about-manifesto">
              TRUVO brings <span className="about-highlight">the thinking and the making</span>{' '}
              closer together. We look{' '}
              <span className="about-highlight">beyond isolated tactics</span> to understand how
              each part of your marketing can create{' '}
              <span className="about-highlight">more value for the whole</span>.
            </p>
          </div>
          <a className="text-link text-link--dark" href="#contact">
            Meet your next marketing partner <ArrowUpRight size={16} />
          </a>
        </div>

        <div className="principles-story-stack">
          {principles.map((principle, index) => {
            const Icon = ICONS[principle.icon];
            return (
              <div
                key={principle.id}
                className={`principle-story-item ${activePrinciple === index ? 'principle-story-item--active' : ''}`}
              >
                <TiltSurface className="principle-card-tilt" maxTilt={4.5}>
                  <article className="principle-card principle-card--story">
                    <span className="principle-card__index">0{index + 1}</span>
                    <Icon className="principle-card__icon" size={24} strokeWidth={1.6} />
                    <h3>{principle.title}</h3>
                    <p>{principle.text}</p>
                  </article>
                </TiltSurface>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
