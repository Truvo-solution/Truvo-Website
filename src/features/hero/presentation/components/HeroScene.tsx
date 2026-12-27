'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { DisciplineId } from '@/features/hero/domain/capabilities';

const SceneFallback = () => <div className="hero-3d-fallback" aria-hidden="true" />;

const HeroTruvoScene = dynamic(
  () =>
    import('@/features/hero/presentation/scenes/HeroTruvoScene').then(
      (module) => module.HeroTruvoScene,
    ),
  {
    ssr: false,
    loading: SceneFallback,
  },
);

export function HeroScene() {
  const [activeDiscipline, setActiveDiscipline] = useState<DisciplineId>('overview');
  const [pageReady, setPageReady] = useState(false);

  // The scene is the heaviest download, so it starts only after the text and fonts have arrived.
  useEffect(() => {
    let timer = 0;
    const start = () => {
      timer = window.setTimeout(() => setPageReady(true), 150);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.removeEventListener('load', start);
      window.clearTimeout(timer);
    };
  }, []);

  if (!pageReady) return <SceneFallback />;
  return (
    <HeroTruvoScene activeDiscipline={activeDiscipline} onSelectDiscipline={setActiveDiscipline} />
  );
}
