import { useState } from 'react';
import { HeroScene, type DisciplineId } from '@/components/three/HeroScene';

/** Self-contained hero 3D island: owns the selected-discipline state the scene needs. */
export default function HeroSceneIsland() {
  const [activeDiscipline, setActiveDiscipline] = useState<DisciplineId>('overview');
  return <HeroScene activeDiscipline={activeDiscipline} onSelectDiscipline={setActiveDiscipline} />;
}
