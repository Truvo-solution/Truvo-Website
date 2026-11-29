import type { ApproachStageText } from '@/content/schemas';

/** Scroll choreography for each stage. Presentation config, deliberately kept out of content. */
interface StageLayout {
  number: string;
  barIndex: number;
  slotClass: string;
  enterStart: number;
  enterEnd: number;
  focusStart: number;
  focusEnd: number;
  targetProgress: number;
}

export interface ApproachStageSpec extends StageLayout {
  id: ApproachStageText['id'];
  title: string;
  subtitle: string;
}

export const APPROACH_STAGE_LAYOUT: Record<ApproachStageText['id'], StageLayout> = {
  discover: {
    number: '01',
    barIndex: 1,
    slotClass: 'scroll-stage--discover',
    enterStart: 0.02,
    enterEnd: 0.14,
    focusStart: 0.0,
    focusEnd: 0.27,
    targetProgress: 0.15,
  },
  define: {
    number: '02',
    barIndex: 3,
    slotClass: 'scroll-stage--define',
    enterStart: 0.22,
    enterEnd: 0.34,
    focusStart: 0.27,
    focusEnd: 0.52,
    targetProgress: 0.4,
  },
  create: {
    number: '03',
    barIndex: 6,
    slotClass: 'scroll-stage--create',
    enterStart: 0.46,
    enterEnd: 0.58,
    focusStart: 0.52,
    focusEnd: 0.76,
    targetProgress: 0.65,
  },
  improve: {
    number: '04',
    barIndex: 8,
    slotClass: 'scroll-stage--improve',
    enterStart: 0.68,
    enterEnd: 0.8,
    focusStart: 0.76,
    focusEnd: 1.01,
    targetProgress: 0.94,
  },
};

/** Merges approved stage text from content with the fixed scroll layout. */
export function buildApproachStages(text: readonly ApproachStageText[]): ApproachStageSpec[] {
  return text.map((stage) => ({ ...APPROACH_STAGE_LAYOUT[stage.id], ...stage }));
}
