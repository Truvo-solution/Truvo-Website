export type CapabilityId = 'systems' | 'software' | 'automation' | 'solutions' | 'websites';
export type DisciplineId = 'overview' | CapabilityId;

export interface CapabilityMeta {
  id: CapabilityId;
  label: string;
}

export const CAPABILITIES: CapabilityMeta[] = [
  { id: 'systems', label: 'SYSTEMS' },
  { id: 'software', label: 'SOFTWARE' },
  { id: 'automation', label: 'AUTOMATION' },
  { id: 'solutions', label: 'SOLUTIONS' },
  { id: 'websites', label: 'WEBSITES' },
];
