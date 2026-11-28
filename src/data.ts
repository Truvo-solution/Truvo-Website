import type { LucideIcon } from 'lucide-react';
import {
  Aperture,
  ArrowUpRight,
  BarChart3,
  Clapperboard,
  Compass,
  Layers3,
  MousePointer2,
  PanelsTopLeft,
  ScanSearch,
  Sparkles,
  Target,
} from 'lucide-react';

export type Service = {
  number: string;
  title: string;
  description: string;
  detail: string;
  icon: LucideIcon;
  tags: string[];
};

export const services: Service[] = [
  {
    number: '01',
    title: 'Brand strategy',
    description: 'Find the sharpest expression of what makes your business matter.',
    detail:
      'We turn audience insight, business ambition and market context into a clear position your whole marketing ecosystem can build from.',
    icon: Compass,
    tags: ['Positioning', 'Messaging', 'Brand direction'],
  },
  {
    number: '02',
    title: 'Creative & content',
    description: 'Make the right people stop, look, feel and remember.',
    detail:
      'From campaign platforms to always-on content, we create purposeful ideas and assets that give your brand a consistent point of view.',
    icon: Clapperboard,
    tags: ['Creative direction', 'Social content', 'Campaigns'],
  },
  {
    number: '03',
    title: 'Performance marketing',
    description: 'Put sharper thinking behind every click, view and conversion.',
    detail:
      'We plan, launch and improve paid media with a focus on the audience, the offer, the creative and the business outcome—not vanity metrics.',
    icon: BarChart3,
    tags: ['Paid media', 'Testing', 'Optimisation'],
  },
  {
    number: '04',
    title: 'Website & funnel design',
    description: 'Turn attention into a clear next step for your customer.',
    detail:
      'We shape digital journeys, landing pages and conversion experiences that make it easier for people to understand your value and take action.',
    icon: PanelsTopLeft,
    tags: ['Web design', 'Landing pages', 'CRO'],
  },
];

export type WorkConcept = {
  category: 'Brand' | 'Creative' | 'Digital';
  eyebrow: string;
  title: string;
  description: string;
  art: string;
  icon: LucideIcon;
};

// These are illustrative creative directions, not claimed client case studies.
export const workConcepts: WorkConcept[] = [
  {
    category: 'Brand',
    eyebrow: 'BRAND WORLD / CONCEPT',
    title: 'A clearer point of view.',
    description:
      'A confident identity system built around a distinct position and a recognisable visual language.',
    art: 'art-brand',
    icon: Aperture,
  },
  {
    category: 'Creative',
    eyebrow: 'CAMPAIGN SYSTEM / CONCEPT',
    title: 'Ideas with momentum.',
    description:
      'A modular campaign direction designed to flex across social, paid media and brand touchpoints.',
    art: 'art-campaign',
    icon: Sparkles,
  },
  {
    category: 'Digital',
    eyebrow: 'DIGITAL EXPERIENCE / CONCEPT',
    title: 'Less friction. More action.',
    description:
      'A conversion-focused digital journey that makes the offer easier to understand and act on.',
    art: 'art-digital',
    icon: MousePointer2,
  },
];

export const processSteps = [
  {
    number: '01',
    title: 'Discover',
    text: 'Get close to the business, audience, offer and opportunity.',
  },
  {
    number: '02',
    title: 'Define',
    text: 'Set the direction, priorities, channels and measures of success.',
  },
  {
    number: '03',
    title: 'Create',
    text: 'Build the campaigns, content and experiences that bring the plan to life.',
  },
  {
    number: '04',
    title: 'Improve',
    text: 'Learn from the work, sharpen what matters and keep moving forward.',
  },
];

export interface ApproachStageSpec {
  id: 'discover' | 'define' | 'create' | 'improve';
  number: string;
  title: string;
  subtitle: string;
  barIndex: number;
  slotClass: string;
  enterStart: number;
  enterEnd: number;
  focusStart: number;
  focusEnd: number;
  targetProgress: number;
}

export const APPROACH_STAGES: ApproachStageSpec[] = [
  {
    id: 'discover',
    number: '01',
    title: 'Discover',
    subtitle: 'Get close to the business, audience, offer and opportunity.',
    barIndex: 1,
    slotClass: 'scroll-stage--discover',
    enterStart: 0.02,
    enterEnd: 0.14,
    focusStart: 0.0,
    focusEnd: 0.27,
    targetProgress: 0.15,
  },
  {
    id: 'define',
    number: '02',
    title: 'Define',
    subtitle: 'Set the direction, priorities, channels and measures of success.',
    barIndex: 3,
    slotClass: 'scroll-stage--define',
    enterStart: 0.22,
    enterEnd: 0.34,
    focusStart: 0.27,
    focusEnd: 0.52,
    targetProgress: 0.4,
  },
  {
    id: 'create',
    number: '03',
    title: 'Create',
    subtitle: 'Build the campaigns, content and experiences that bring the plan to life.',
    barIndex: 6,
    slotClass: 'scroll-stage--create',
    enterStart: 0.46,
    enterEnd: 0.58,
    focusStart: 0.52,
    focusEnd: 0.76,
    targetProgress: 0.65,
  },
  {
    id: 'improve',
    number: '04',
    title: 'Improve',
    subtitle: 'Learn from the work, sharpen what matters and keep moving forward.',
    barIndex: 8,
    slotClass: 'scroll-stage--improve',
    enterStart: 0.68,
    enterEnd: 0.8,
    focusStart: 0.76,
    focusEnd: 1.01,
    targetProgress: 0.94,
  },
];

export const principles = [
  {
    icon: Target,
    title: 'Clarity before activity',
    text: 'Every good marketing decision starts with understanding the problem worth solving.',
  },
  {
    icon: Layers3,
    title: 'Connected by design',
    text: 'Brand, creative, media and digital should work together—not compete for attention.',
  },
  {
    icon: ScanSearch,
    title: 'Curious by default',
    text: 'We ask better questions, test our assumptions and make room for new learning.',
  },
  {
    icon: ArrowUpRight,
    title: 'Progress you can see',
    text: 'Clear priorities, visible ownership and useful reporting keep the work moving.',
  },
];
