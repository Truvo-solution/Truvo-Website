export type CapabilityId = 'system' | 'strategy' | 'creative' | 'performance' | 'digital';
export type DisciplineId = 'overview' | CapabilityId;

export interface CapabilityMeta {
  id: CapabilityId;
  label: string;
}

export const CAPABILITIES: CapabilityMeta[] = [
  { id: 'system', label: 'SYSTEM' },
  { id: 'strategy', label: 'STRATEGY' },
  { id: 'creative', label: 'CREATIVE' },
  { id: 'performance', label: 'PERFORMANCE' },
  { id: 'digital', label: 'DIGITAL' },
];
