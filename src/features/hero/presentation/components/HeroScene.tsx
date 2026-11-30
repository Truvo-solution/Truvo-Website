'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { DisciplineId } from '@/features/hero/domain/capabilities';

const HeroNexusScene = dynamic(
  () =>
    import('@/features/hero/presentation/scenes/HeroNexusScene').then(
      (module) => module.HeroNexusScene,
    ),
  {
    ssr: false,
    loading: () => <div className="hero-3d-fallback" aria-hidden="true" />,
  },
);

export function HeroScene() {
  const [activeDiscipline, setActiveDiscipline] = useState<DisciplineId>('overview');
  return (
    <HeroNexusScene activeDiscipline={activeDiscipline} onSelectDiscipline={setActiveDiscipline} />
  );
}
