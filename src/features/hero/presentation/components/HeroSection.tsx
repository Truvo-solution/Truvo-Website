import { ArrowDown, Check } from 'lucide-react';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { HeroScene } from '@/features/hero/presentation/components/HeroScene';
export function HeroSection() {
  return (
    <section className="hero hero--3d section-dark" id="top">
      <div className="hero-3d-backdrop">
        <HeroScene />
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
            We connect strategy, creative and performance to help ambitious brands move forward with
            clarity.
          </p>
          <div className="hero-actions">
            <BookACallLink
              variant="startProject"
              defaultLabel="LET'S BUILD SOMETHING"
              href="#contact"
            />
            <a className="text-link text-link--light" href="#services">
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
  );
}
