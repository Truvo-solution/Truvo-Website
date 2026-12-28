'use client';

import { useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowUp, ArrowUpRight, HelpCircle } from 'lucide-react';
import { AppConfig } from '@/shared/config/AppConfig';
import { scrollToSectionHash } from '@/shared/lib/browser/navigation';
import { cn } from '@/shared/lib/cn';
import { faqDeckCards, faqItems, faqSectionCopy, type FaqItem } from '@/features/faq/domain/faqs';
import { useFaqAnimation } from '@/features/faq/presentation/hooks/useFaqAnimation';

const ACCORDION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function FAQSection({ items = faqItems }: { items?: readonly FaqItem[] }) {
  const { sectionRef } = useFaqAnimation();
  const prefersReducedMotion = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  const handleToggle = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  const handleScrollToContact = () => {
    scrollToSectionHash('#contact');
  };

  return (
    <section
      ref={sectionRef}
      id="faq"
      className="faq-section section-pad"
      aria-labelledby="faq-heading"
    >
      <div className="container">
        <div className="faq-split">
          {/* LEFT COLUMN — Sticky Editorial Heading + TRUVO Visual Deck & Floating Pill */}
          <div className="faq-left">
            <p className="eyebrow faq-eyebrow faq-intro-reveal">
              <span className="eyebrow__mark" aria-hidden="true" />
              {faqSectionCopy.eyebrow}
            </p>
            <h2 id="faq-heading" className="faq-headline faq-intro-reveal">
              {faqSectionCopy.headline}
            </h2>
            <p className="faq-supporting faq-intro-reveal">{faqSectionCopy.supportingText}</p>

            {/* Reference-matched fanned 4-card visual deck + floating Ask a question pill */}
            <div className="faq-visual-deck faq-intro-reveal">
              <div className="faq-deck-cards">
                {faqDeckCards.map((card) => (
                  <div key={card.id} className={cn('faq-deck-card', card.slotClass)}>
                    <Image
                      src={card.src}
                      alt={card.alt}
                      fill
                      sizes="(max-width: 640px) 118px, 148px"
                      className="faq-deck-card__img"
                      style={{ objectPosition: card.objectPosition }}
                    />
                  </div>
                ))}
              </div>

              <button type="button" className="faq-ask-pill" onClick={handleScrollToContact}>
                <HelpCircle size={16} aria-hidden="true" />
                <span>{faqSectionCopy.askButtonLabel}</span>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN — Editorial Accordion List */}
          <div className="faq-list" role="list">
            {items.map((item) => {
              const isOpen = openId === item.id;
              const triggerId = `${item.id}-trigger`;
              const panelId = `${item.id}-panel`;

              return (
                <div
                  key={item.id}
                  role="listitem"
                  className={cn('faq-item', isOpen && 'faq-item--open')}
                >
                  <h3 className="faq-item__heading">
                    <button
                      id={triggerId}
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => handleToggle(item.id)}
                    >
                      <span className="faq-trigger__question">{item.question}</span>
                      <span className="faq-trigger__icon" aria-hidden="true">
                        {isOpen ? (
                          <ArrowUp size={17} strokeWidth={2} />
                        ) : (
                          <ArrowDown size={17} strokeWidth={1.8} />
                        )}
                      </span>
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        className="faq-answer-wrap"
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1, height: 'auto' }
                            : { opacity: 0, height: 0 }
                        }
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0, height: 0 }
                            : { opacity: 0, height: 0 }
                        }
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { duration: 0.34, ease: ACCORDION_EASE }
                        }
                      >
                        <div className="faq-answer">
                          <p>{item.answer}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        {/* Reference-matched dark rounded closing CTA banner */}
        <div className="faq-bottom-banner">
          <div className="faq-bottom-banner__copy">
            <span className="faq-bottom-banner__eyebrow">TRUVO · NEXT STEP</span>
            <h3 className="faq-bottom-banner__title">{faqSectionCopy.bannerTitle}</h3>
          </div>
          <div className="faq-bottom-banner__actions">
            <button
              type="button"
              className="faq-banner-pill faq-banner-pill--primary"
              onClick={handleScrollToContact}
            >
              <span>{faqSectionCopy.bannerPrimaryCta}</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </button>
            <a
              href={`mailto:${AppConfig.email}`}
              className="faq-banner-pill faq-banner-pill--outline"
            >
              <span>{faqSectionCopy.bannerSecondaryCta}</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
