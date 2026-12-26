'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { DisciplineId } from '@/features/hero/domain/capabilities';

const HeroTruvoScene = dynamic(
  () =>
    import('@/features/hero/presentation/scenes/HeroTruvoScene').then(
      (module) => module.HeroTruvoScene,
    ),
  {
    ssr: false,
    loading: () => <div className="hero-3d-fallback" aria-hidden="true" />,
  },
);

export function HeroScene() {
  const [activeDiscipline, setActiveDiscipline] = useState<DisciplineId>('overview');
  return (
    <HeroTruvoScene activeDiscipline={activeDiscipline} onSelectDiscipline={setActiveDiscipline} />
  );
}
