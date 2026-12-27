export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const faqSectionCopy = {
  eyebrow: 'FREQUENTLY ASKED QUESTIONS',
  headline: 'Everything you need to know before we build something great.',
  supportingText: 'Simple answers about what we build, how we work and what happens after launch.',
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
      'We build business automation, management systems, custom software and websites. If you have a problem but are not sure what you need, we also help you find the right IT solution.',
  },
  {
    id: 'faq-02',
    question: 'What kind of businesses do you work with?',
    answer:
      'Any business that wants to save time, reduce manual work or serve its customers better with technology. You do not need a technical team or technical knowledge.',
  },
  {
    id: 'faq-03',
    question: 'How does the process work?',
    answer:
      'There are four steps. We understand how your business works today, give you a clear plan, build it step by step while showing you the progress, and support you after launch.',
  },
  {
    id: 'faq-04',
    question: 'How much does a project cost?',
    answer:
      'It depends on what you need and how complex it is. After we understand your requirements, we send you a quotation, so you know the price before any work starts.',
  },
  {
    id: 'faq-05',
    question: 'How long does a project take?',
    answer:
      'It depends on the size of the project. A website is usually quicker to build than a full management system. You get a timeline together with the plan.',
  },
  {
    id: 'faq-06',
    question: 'Can you connect to the software we already use?',
    answer:
      'In many cases, yes. We first check what your current tools and spreadsheets allow, then tell you clearly what can be connected and what cannot.',
  },
  {
    id: 'faq-07',
    question: 'Do you help after the project is finished?',
    answer:
      'Yes. We help your team start using the system and stay in touch after launch. We agree on what the support covers before the project begins.',
  },
  {
    id: 'faq-08',
    question: 'How do we get started?',
    answer:
      'Book a 15-minute call from the contact section and tell us what slows your business down. You can also send us an email.',
  },
];
