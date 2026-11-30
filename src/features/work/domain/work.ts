export type WorkConcept = {
  category: 'Brand' | 'Creative' | 'Digital';
  eyebrow: string;
  title: string;
  description: string;
};

// These are illustrative creative directions, not claimed client case studies.
export const workConcepts: WorkConcept[] = [
  {
    category: 'Brand',
    eyebrow: 'BRAND WORLD / CONCEPT',
    title: 'A clearer point of view.',
    description:
      'A confident identity system built around a distinct position and a recognisable visual language.',
  },
  {
    category: 'Creative',
    eyebrow: 'CAMPAIGN SYSTEM / CONCEPT',
    title: 'Ideas with momentum.',
    description:
      'A modular campaign direction designed to flex across social, paid media and brand touchpoints.',
  },
  {
    category: 'Digital',
    eyebrow: 'DIGITAL EXPERIENCE / CONCEPT',
    title: 'Less friction. More action.',
    description:
      'A conversion-focused digital journey that makes the offer easier to understand and act on.',
  },
];

export const workFilters = ['All', 'Brand', 'Creative', 'Digital'] as const;
export type WorkFilter = (typeof workFilters)[number];
export function filterWorkConcepts(
  source: readonly WorkConcept[],
  filter: WorkFilter,
): WorkConcept[] {
  return source.filter((item) => filter === 'All' || item.category === filter);
}
