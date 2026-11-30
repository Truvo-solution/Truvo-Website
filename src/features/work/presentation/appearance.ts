import { Aperture, MousePointer2, Sparkles, type LucideIcon } from 'lucide-react';
import type { WorkConcept } from '@/features/work/domain/work';
export const workAppearance: Record<WorkConcept['category'], { icon: LucideIcon; art: string }> = {
  Brand: { icon: Aperture, art: 'art-brand' },
  Creative: { icon: Sparkles, art: 'art-campaign' },
  Digital: { icon: MousePointer2, art: 'art-digital' },
};
