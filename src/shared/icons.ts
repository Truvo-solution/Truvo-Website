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
import type { IconName } from '@/content/schemas';

/** Content refers to icons by name so it stays serializable and editable as JSON. */
export const ICONS: Record<IconName, LucideIcon> = {
  compass: Compass,
  clapperboard: Clapperboard,
  sparkles: Sparkles,
  'panels-top-left': PanelsTopLeft,
  'bar-chart': BarChart3,
  aperture: Aperture,
  'mouse-pointer': MousePointer2,
  target: Target,
  layers: Layers3,
  'scan-search': ScanSearch,
  'arrow-up-right': ArrowUpRight,
};
