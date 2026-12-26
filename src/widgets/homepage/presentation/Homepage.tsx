import { Header } from '@/widgets/site-shell';
import { GetInTouch } from '@/shared/ui/BookACallLink';

import { ServicesSection } from '@/features/services';
import { WorkSection, getHomepageProjectSection } from '@/features/work';
import { ApproachSection } from '@/features/approach';
import { ReviewsSection } from '@/features/reviews';
import { AboutSection } from '@/features/about';
import { ContactSection } from '@/features/contact';
import { FAQSection } from '@/features/faq';
import { AppConfig } from '@/shared/config/AppConfig';
import { Footer } from '@/widgets/site-shell';

import { HeroSection } from '@/features/hero';
import { MarketingEffects } from '@/widgets/homepage/presentation/MarketingEffects';
export async function Homepage() {
  const projectSection = await getHomepageProjectSection();
  return (
    <>
      <Header projectsVisible={projectSection.visible} />
      <MarketingEffects projectsVisible={projectSection.visible} />
      <main id="main">
        {/* SECTION 01 — HERO */}
        <HeroSection />

        {/* SECTION 02 — CAPABILITY PARALLAX RIBBON */}
        <section className="capability-strip" aria-label="Nexus Lab capabilities">
          <div className="container capability-strip__inner">
            <p>
              ONE PARTNER.
              <br />
              <strong>CONNECTED CAPABILITIES.</strong>
            </p>
            <div className="capability-strip__items">
              <span>Brand strategy</span>
              <i />
              <span>Creative & content</span>
              <i />
              <span>Performance</span>
              <i />
              <span>Digital experiences</span>
            </div>
          </div>
        </section>

        {/* SECTION 03 — SERVICES (Sticky Left Heading + 3D Layered Depth Stack) */}
        <ServicesSection />

        {/* SECTION 04 — WORK / CREATIVE DIRECTIONS (Pinned Horizontal 3D Showcase) */}
        {projectSection.visible && <WorkSection projects={projectSection.projects} />}

        {/* SECTION 05 — OUR APPROACH (6-Scene Scroll-Driven 3D Growth Experience + Process Journey) */}
        <ApproachSection />

        {/* SECTION 06 — CLIENT REVIEWS / THE EXPERIENCE */}
        <ReviewsSection />

        {/* SECTION 07 — ABOUT / WHY NEXUS LAB (Sticky Storytelling + Orange Phrase Highlights) */}
        <AboutSection />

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
              <GetInTouch tone="black" href="#contact" />
            </div>
            <span className="cta-band__spark" aria-hidden="true">
              ✳
            </span>
          </div>
        </section>

        <ContactSection />

        {/* SECTION 09 — FREQUENTLY ASKED QUESTIONS */}
        <FAQSection />
      </main>
      <Footer year={AppConfig.copyrightYear} projectsVisible={projectSection.visible} />
    </>
  );
}
