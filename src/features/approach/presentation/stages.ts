import { processSteps } from '@/features/approach/domain/process';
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

const choreography: Omit<ApproachStageSpec, 'number' | 'title' | 'subtitle'>[] = [
  {
    id: 'discover',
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
    barIndex: 8,
    slotClass: 'scroll-stage--improve',
    enterStart: 0.68,
    enterEnd: 0.8,
    focusStart: 0.76,
    focusEnd: 1.01,
    targetProgress: 0.94,
  },
];

export const APPROACH_STAGES: ApproachStageSpec[] = choreography.map((stage, index) => ({
  ...stage,
  number: processSteps[index].number,
  title: processSteps[index].title,
  subtitle: processSteps[index].text,
}));
