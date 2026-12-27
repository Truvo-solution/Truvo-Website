import { Header } from '@/widgets/site-shell';

import { ServicesSection, type Service } from '@/features/services';
import { ApproachSection } from '@/features/approach';
import { AboutSection } from '@/features/about';
import { ContactSection } from '@/features/contact';
import { FAQSection, type FaqItem } from '@/features/faq';
import { AppConfig } from '@/shared/config/AppConfig';
import { Footer } from '@/widgets/site-shell';

import { HeroSection } from '@/features/hero';
import { MarketingEffects } from '@/widgets/homepage/presentation/MarketingEffects';

interface HomepageProps {
  services: readonly Service[];
  faqs: readonly FaqItem[];
}

export function Homepage({ services, faqs }: HomepageProps) {
  return (
    <>
      <Header />
      <MarketingEffects />
      <main id="main">
        {/* SECTION 01 — HERO */}
        <HeroSection />

        {/* SECTION 03 — SERVICES (Sticky Left Heading + 3D Layered Depth Stack) */}
        <ServicesSection services={services} />

        {/* SECTION 05 — OUR APPROACH (Scroll-Driven 3D: Scattered Parts Become One System) */}
        <ApproachSection />

        {/* SECTION 07 — ABOUT / WHY TRUVO (Sticky Storytelling + Orange Phrase Highlights) */}
        <AboutSection />

        <ContactSection />

        {/* SECTION 09 — FREQUENTLY ASKED QUESTIONS */}
        <FAQSection items={faqs} />
      </main>
      <Footer year={AppConfig.copyrightYear} />
    </>
  );
}
