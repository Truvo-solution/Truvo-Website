import { processSteps } from '@/features/approach/domain/process';
export interface ApproachStageSpec {
  id: 'understand' | 'plan' | 'build' | 'support';
  number: string;
  title: string;
  subtitle: string;
  slotClass: string;
  enterStart: number;
  enterEnd: number;
  focusStart: number;
  focusEnd: number;
  targetProgress: number;
}

const choreography: Omit<ApproachStageSpec, 'number' | 'title' | 'subtitle'>[] = [
  {
    id: 'understand',
    slotClass: 'scroll-stage--understand',
    enterStart: 0.02,
    enterEnd: 0.14,
    focusStart: 0.0,
    focusEnd: 0.27,
    targetProgress: 0.15,
  },
  {
    id: 'plan',
    slotClass: 'scroll-stage--plan',
    enterStart: 0.22,
    enterEnd: 0.34,
    focusStart: 0.27,
    focusEnd: 0.52,
    targetProgress: 0.4,
  },
  {
    id: 'build',
    slotClass: 'scroll-stage--build',
    enterStart: 0.46,
    enterEnd: 0.58,
    focusStart: 0.52,
    focusEnd: 0.76,
    targetProgress: 0.65,
  },
  {
    id: 'support',
    slotClass: 'scroll-stage--support',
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
