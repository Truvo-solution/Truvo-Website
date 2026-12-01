export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface FaqDeckCard {
  id: string;
  src: string;
  alt: string;
  slotClass: string;
  objectPosition: string;
}

export const faqDeckCards: readonly FaqDeckCard[] = [
  {
    id: 'faq-card-01',
    src: '/assets/faq-cards/faq-card-01.jpg',
    alt: 'Green crocodile streetwear and sneaker illustration',
    slotClass: 'faq-deck-card--1',
    objectPosition: 'center 35%',
  },
  {
    id: 'faq-card-02',
    src: '/assets/faq-cards/faq-card-02.jpg',
    alt: 'Urban street-sign illustration on a yellow background',
    slotClass: 'faq-deck-card--2',
    objectPosition: 'center center',
  },
  {
    id: 'faq-card-03',
    src: '/assets/faq-cards/faq-card-03.jpg',
    alt: 'Illustrated character with a white cat',
    slotClass: 'faq-deck-card--3',
    objectPosition: 'center 22%',
  },
  {
    id: 'faq-card-04',
    src: '/assets/faq-cards/faq-card-04.jpg',
    alt: 'Yellow monster character illustration against a blue sky background',
    slotClass: 'faq-deck-card--4',
    objectPosition: 'center 25%',
  },
];

export const faqSectionCopy = {
  eyebrow: 'FREQUENTLY ASKED QUESTIONS',
  headline: 'Everything you need to know before we build something great.',
  supportingText:
    'Got questions about working with TRUVO? Find out how we approach strategy, creativity and digital growth.',
  askButtonLabel: 'Ask a question',
  bannerTitle: 'Have a project in mind? Let’s talk.',
  bannerPrimaryCta: 'Start a conversation',
  bannerSecondaryCta: 'Email TRUVO',
} as const;

export const faqItems: readonly FaqItem[] = [
  {
    id: 'faq-01',
    question: 'What services does TRUVO offer?',
    answer:
      'TRUVO provides digital marketing, social media management, branding and creative services, SEO, website development, paid advertising, content production and marketing strategy. We bring these capabilities together based on your business objectives.',
  },
  {
    id: 'faq-02',
    question: 'Who can work with TRUVO?',
    answer:
      'We work with businesses and brands looking to strengthen their digital presence, communicate more effectively and build sustainable growth through strategic marketing and creative execution.',
  },
  {
    id: 'faq-03',
    question: 'How does the process work?',
    answer:
      'We begin by understanding your business, audience and objectives. From there, we develop a strategic direction, define priorities, execute the agreed work and evaluate performance to identify opportunities for improvement.',
  },
  {
    id: 'faq-04',
    question: 'Can TRUVO manage our social media accounts?',
    answer:
      'Yes. Social media management is one of our services. Our approach can include content planning, creative development, publishing and performance evaluation according to the agreed scope.',
  },
  {
    id: 'faq-05',
    question: 'How long does it take to see marketing results?',
    answer:
      'It depends on the service, competition, industry and starting point. Paid advertising, SEO, content and brand-building activities have different timelines. We focus on measurable progress and realistic expectations rather than promising instant results.',
  },
  {
    id: 'faq-06',
    question: 'Does TRUVO provide website development?',
    answer:
      'Yes. Website development is part of our service offering. We focus on creating professional digital experiences that support your brand, user experience and business objectives.',
  },
  {
    id: 'faq-07',
    question: 'How much do TRUVO services cost?',
    answer:
      'Pricing depends on your requirements, project complexity, deliverables and engagement scope. After understanding your needs, we can prepare a suitable proposal or quotation.',
  },
  {
    id: 'faq-08',
    question: 'Can I combine multiple marketing services?',
    answer:
      'Yes. Different services can be combined into a connected marketing approach based on your business priorities and agreed scope.',
  },
  {
    id: 'faq-09',
    question: 'How do we get started?',
    answer:
      'Simply get in touch with TRUVO. Tell us about your business and goals, and we can arrange an introductory conversation to understand your requirements.',
  },
  {
    id: 'faq-10',
    question: 'How can I contact TRUVO?',
    answer:
      'You can use the Get in Touch section on our website to submit a project enquiry or book an introductory meeting.',
  },
];
