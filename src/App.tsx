import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, Check } from 'lucide-react';
import { Header, scrollToSectionHash } from './components/Header';
import { BookACallLink, GetInTouch } from './components/BookACallLink';
import { SectionHeading } from './components/SectionHeading';
import { ServicesSection } from './components/ServicesSection';
import { WorkSection } from './components/WorkSection';
import { ApproachSection } from './components/ApproachSection';
import { ReviewsSection } from './components/sections/reviews-section';
import { AboutSection } from './components/AboutSection';
import { ContactForm } from './components/ContactForm';
import { Footer } from './components/Footer';
import { HeroScene, type DisciplineId } from './components/three/HeroScene';
import type { SiteContent } from '@/content/site-content';
import { buildApproachStages } from '@/features/approach/stages';

gsap.registerPlugin(ScrollTrigger);

export interface AppProps {
  content: SiteContent;
}

function App({ content }: AppProps) {
  const { site, services, workConcepts, principles, testimonials } = content;
  const approachStages = useMemo(
    () => buildApproachStages(content.approachStages),
    [content.approachStages],
  );
  const [activeDiscipline, setActiveDiscipline] = useState<DisciplineId>('overview');
  const mainRef = useRef<HTMLElement>(null);

  // Global cinematic scroll choreography for Hero, Capability Strip, Final CTA, and Contact
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const main = mainRef.current;
    if (!main) return;

    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      // SECTION 01 — HERO: Masked line-by-line headline + staggered entry
      const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      heroTl
        .from('.hero-eyebrow-reveal', { y: 18, opacity: 0, duration: 0.65 })
        .from('.hero-line-inner', { yPercent: 112, duration: 0.92, stagger: 0.12 }, '-=0.4')
        .from('.hero-copy__lead', { y: 22, opacity: 0, duration: 0.72 }, '-=0.52')
        .from('.hero-actions > *', { y: 18, opacity: 0, duration: 0.6, stagger: 0.1 }, '-=0.45')
        .from('.hero-points > span', { y: 14, opacity: 0, duration: 0.5, stagger: 0.08 }, '-=0.4');

      // Desktop-only scroll-linked cinematic exit & parallax transitions
      mm.add('(min-width: 1024px)', () => {
        // Hero scroll-out choreography: headline scales/fades, 3D backdrop shifts in depth
        gsap.to('.hero-copy', {
          y: -68,
          scale: 0.93,
          opacity: 0.22,
          ease: 'none',
          scrollTrigger: {
            trigger: '#top',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        });

        gsap.to('.hero-3d-backdrop', {
          yPercent: 11,
          scale: 1.07,
          ease: 'none',
          scrollTrigger: {
            trigger: '#top',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        });

        // Capability strip opposing parallax ribbon
        gsap.fromTo(
          '.capability-strip__items',
          { x: 26 },
          {
            x: -26,
            ease: 'none',
            scrollTrigger: {
              trigger: '.capability-strip',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          },
        );

        // Final CTA expanding orange radial architecture & parallax spark
        gsap.fromTo(
          '.cta-band__ring',
          { scale: 0.65, rotate: -18, opacity: 0.35 },
          {
            scale: 1.32,
            rotate: 22,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.cta-band',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          },
        );

        gsap.fromTo(
          '.cta-band__spark',
          { y: 36, rotate: -35 },
          {
            y: -36,
            rotate: 45,
            ease: 'none',
            scrollTrigger: {
              trigger: '.cta-band',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          },
        );

        // Contact ambient ring parallax
        gsap.fromTo(
          '.contact-ambient-ring',
          { scale: 0.85, y: 40 },
          {
            scale: 1.15,
            y: -40,
            ease: 'none',
            scrollTrigger: {
              trigger: '#contact',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
            },
          },
        );
      });

      // Mobile-specific reversible touch-scroll choreography for Hero exit & Capability Strip
      mm.add('(max-width: 800px)', () => {
        gsap.to('.hero-copy', {
          y: -36,
          opacity: 0.32,
          ease: 'none',
          scrollTrigger: {
            trigger: '#top',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
        });

        gsap.to('.hero-3d-backdrop', {
          yPercent: 8,
          scale: 1.06,
          ease: 'none',
          scrollTrigger: {
            trigger: '#top',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
        });

        gsap.fromTo(
          '.capability-strip__items',
          { y: 18, opacity: 0.5 },
          {
            y: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.capability-strip',
              start: 'top 92%',
              end: 'top 55%',
              scrub: 0.4,
              invalidateOnRefresh: true,
            },
          },
        );
      });

      // Masked line reveal for Final CTA headline (all viewports)
      gsap.from('.cta-line-inner', {
        yPercent: 112,
        duration: 0.88,
        stagger: 0.12,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: '.cta-band',
          start: 'top 80%',
          once: true,
        },
      });

      gsap.from('.cta-band__action', {
        y: 26,
        opacity: 0,
        duration: 0.72,
        delay: 0.15,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.cta-band',
          start: 'top 80%',
          once: true,
        },
      });

      // Contact form layered entrance
      gsap.from('.contact-form-wrap', {
        y: 34,
        opacity: 0,
        duration: 0.75,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#contact',
          start: 'top 76%',
          once: true,
        },
      });
    }, main);

    // Ensure browser back/forward hash navigation lands cleanly with pinned sections
    const onHashChange = () => {
      if (window.location.hash) {
        scrollToSectionHash(window.location.hash);
      }
    };
    const onOrientationChange = () => {
      window.setTimeout(() => ScrollTrigger.refresh(), 220);
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('orientationchange', onOrientationChange);

    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('orientationchange', onOrientationChange);
      mm.revert();
      ctx.revert();
    };
  }, []);

  return (
    <>
      <Header />
      <main id="main" ref={mainRef}>
        {/* SECTION 01 — HERO */}
        <section className="hero hero--3d section-dark" id="top">
          <div className="hero-3d-backdrop">
            <HeroScene
              activeDiscipline={activeDiscipline}
              onSelectDiscipline={setActiveDiscipline}
            />
            <div className="hero-3d-vignette" aria-hidden="true" />
          </div>

          <div className="container hero-layout hero-layout--3d">
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow-reveal">
                <span className="eyebrow__mark" aria-hidden="true" />
                INDEPENDENT MARKETING AGENCY
              </p>
              <h1>
                <span className="line-mask">
                  <span className="hero-line-inner">Make your next</span>
                </span>
                <span className="line-mask">
                  <span className="hero-line-inner">
                    move <em>matter.</em>
                  </span>
                </span>
              </h1>
              <p className="hero-copy__lead">
                We connect strategy, creative and performance to help ambitious brands move forward
                with clarity.
              </p>
              <div className="hero-actions">
                <BookACallLink
                  variant="startProject"
                  defaultLabel="LET'S BUILD SOMETHING"
                  href="#contact"
                  onNavigateHash={scrollToSectionHash}
                />
                <a
                  className="text-link text-link--light"
                  href="#services"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSectionHash('#services');
                  }}
                >
                  Explore what we do <ArrowDown size={15} />
                </a>
              </div>
              <div className="hero-points" aria-label="Our principles">
                <span>
                  <Check size={14} /> Strategy-led
                </span>
                <span>
                  <Check size={14} /> Creative-minded
                </span>
                <span>
                  <Check size={14} /> Performance-aware
                </span>
              </div>
            </div>
          </div>

          <div className="hero-bottom container">
            <span>FROM FIRST IMPRESSION</span>
            <span className="hero-bottom__line" aria-hidden="true" />
            <span>
              TO THE NEXT ACTION <ArrowDown size={13} />
            </span>
          </div>
        </section>

        {/* SECTION 02 — CAPABILITY PARALLAX RIBBON */}
        <section className="capability-strip" aria-label="TRUVO capabilities">
          <div className="container capability-strip__inner">
            <p>
              ONE PARTNER.
              <br />
              <strong>CONNECTED CAPABILITIES.</strong>
            </p>
            <div className="capability-strip__items">
              {services.map((service, index) => (
                <Fragment key={service.id}>
                  {index > 0 && <i />}
                  <span>{service.title}</span>
                </Fragment>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 03 — SERVICES (Sticky Left Heading + 3D Layered Depth Stack) */}
        {services.length > 0 && <ServicesSection services={services} />}

        {/* SECTION 04 — WORK / CREATIVE DIRECTIONS (Pinned Horizontal 3D Showcase) */}
        {workConcepts.length > 0 && <WorkSection workConcepts={workConcepts} />}

        {/* SECTION 05 — OUR APPROACH (6-Scene Scroll-Driven 3D Growth Experience + Process Journey) */}
        {approachStages.length > 0 && <ApproachSection stages={approachStages} />}

        {/* SECTION 06 — CLIENT REVIEWS / THE EXPERIENCE */}
        <ReviewsSection testimonials={testimonials} />

        {/* SECTION 07 — ABOUT / WHY TRUVO (Sticky Storytelling + Orange Phrase Highlights) */}
        {principles.length > 0 && <AboutSection principles={principles} />}

        {/* SECTION 07 — FINAL CTA */}
        <section className="cta-band">
          <div className="cta-band__ring" aria-hidden="true" />
          <div className="container cta-band__inner">
            <div>
              <p className="eyebrow eyebrow--dark">
                <span className="eyebrow__mark" aria-hidden="true" />
                YOUR NEXT CHAPTER STARTS HERE
              </p>
              <h2>
                <span className="line-mask">
                  <span className="cta-line-inner">Ready to make</span>
                </span>
                <span className="line-mask">
                  <span className="cta-line-inner">
                    something <em>move?</em>
                  </span>
                </span>
              </h2>
            </div>
            <div className="cta-band__action">
              <p>
                Tell us where you want to go. We'll help you work out what it takes to get there.
              </p>
              <GetInTouch tone="black" href="#contact" onNavigateHash={scrollToSectionHash} />
            </div>
            <span className="cta-band__spark" aria-hidden="true">
              ✳
            </span>
          </div>
        </section>

        {/* SECTION 08 — CONTACT */}
        <section className="contact-section section-dark section-pad" id="contact">
          <div className="contact-ambient-ring" aria-hidden="true" />
          <div className="container contact-layout">
            <div className="contact-copy contact-copy--sticky">
              <SectionHeading
                eyebrow="LET'S CONNECT"
                title="Tell us what you're working towards."
                description="A new brand, a campaign that needs a sharper edge, or a marketing system ready to scale—we'd love to hear about it."
                light
              />
              <div className="contact-aside">
                <span className="contact-aside__label">GOOD CONVERSATIONS START WITH</span>
                <div>
                  <span>01</span> A clear ambition
                </div>
                <div>
                  <span>02</span> An open mind
                </div>
                <div>
                  <span>03</span> A willingness to move
                </div>
              </div>
              {site.contact.email && (
                <div className="contact-cta-row">
                  <span className="contact-aside__label">PREFER DIRECT EMAIL?</span>
                  <BookACallLink
                    variant="emailUs"
                    size="sm"
                    href={`mailto:${site.contact.email}`}
                    ariaLabel="Email TRUVO directly"
                  />
                </div>
              )}
            </div>
            <div className="contact-form-wrap">
              <div className="contact-form-heading">
                <span>START A PROJECT</span>
                <span>
                  WE'LL TAKE IT FROM HERE <ArrowUpRight size={14} />
                </span>
              </div>
              <ContactForm serviceOptions={services.map((service) => service.title)} />
            </div>
          </div>
        </section>
      </main>
      <Footer site={site} />
    </>
  );
}

export default App;
