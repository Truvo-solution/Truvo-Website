'use client';

import { X } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { FestiveTheme } from '@/features/festive/domain/festiveTheme';
import { createFestiveScene, type FestiveScene } from '../scenes/festiveScene';
import { DiyaCardRow } from './DiyaCardRow';
import { FestiveOrnament } from './FestiveOrnament';
import { LotusCardRow } from './LotusCardRow';
import { PongalTheme } from './PongalTheme';
import { VesakTheme } from './VesakTheme';
import styles from './Festive.module.css';

const DISMISSED_KEY = 'truvo-festive-dismissed';

export function FestiveDecorations({ theme }: { theme: FestiveTheme }) {
  const { style } = theme;
  const pathname = usePathname();
  const reducedMotion = Boolean(useReducedMotion());
  const skyRef = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<FestiveScene | null>(null);
  const [targets, setTargets] = useState<{ logo: Element | null; cards: Element[] }>({
    logo: null,
    cards: [],
  });
  const [played, setPlayed] = useState(false);
  const moving = style !== 'greeting' && !reducedMotion;

  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setTargets({
        logo: document.querySelector('[data-festive-logo]'),
        // The first child is the part that tilts, so the snow moves together with the card.
        cards: [...document.querySelectorAll('[data-snow-surface] > :first-child')],
      }),
    );
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  useEffect(() => {
    if (!moving || !skyRef.current) return;
    const created = createFestiveScene(skyRef.current, style);
    setScene(created);
    return () => {
      created.destroy();
      setScene(null);
    };
  }, [moving, style]);

  return (
    <>
      {moving && <canvas ref={skyRef} className={styles.sky} aria-hidden="true" />}
      {style !== 'greeting' &&
        targets.logo &&
        createPortal(<FestiveOrnament style={style} />, targets.logo)}
      {scene &&
        style === 'snow' &&
        targets.cards.map((card, index) =>
          createPortal(
            <SnowSurface
              scene={scene}
              hint={index === 0 && !played}
              onPlay={() => setPlayed(true)}
            />,
            card,
            `snow-${index}`,
          ),
        )}
      {style === 'deepavali' &&
        targets.cards.map((card, index) =>
          createPortal(
            <DiyaCardRow hint={index === 0 && !played} onPlay={() => setPlayed(true)} />,
            card,
            `diya-${index}`,
          ),
        )}
      {style === 'vesak' &&
        targets.cards.map((card, index) =>
          createPortal(
            <LotusCardRow hint={index === 0 && !played} onPlay={() => setPlayed(true)} />,
            card,
            `lotus-${index}`,
          ),
        )}
      {style === 'pongal' && <PongalTheme pathname={pathname} />}
      {style === 'vesak' && <VesakTheme pathname={pathname} />}
      <Greeting key={pathname} theme={theme} />
    </>
  );
}

interface SnowSurfaceProps {
  scene: FestiveScene;
  hint: boolean;
  onPlay: () => void;
}

function SnowSurface({ scene, hint, onPlay }: SnowSurfaceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const onPlayRef = useRef(onPlay);

  useEffect(() => {
    onPlayRef.current = onPlay;
  }, [onPlay]);

  useEffect(() => {
    if (!canvasRef.current || !handleRef.current) return;
    return scene.addSurface(canvasRef.current, handleRef.current, () => onPlayRef.current());
  }, [scene]);

  return (
    <div className={styles.surface} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.pile} />
      {hint && <span className={styles.hint}>Roll it, throw it, build a snowman</span>}
      <div ref={handleRef} className={styles.handle} data-snow-handle="" />
    </div>
  );
}

function Greeting({ theme }: { theme: FestiveTheme }) {
  const [open, setOpen] = useState(() => readDismissed() !== theme.id);
  const [covering, setCovering] = useState(false);

  useEffect(() => {
    // Step aside at the end of the page, where the message would cover the footer links.
    const links = document.querySelector('[data-festive-clear]');
    if (!links) return;
    const seen = new IntersectionObserver(([entry]) => setCovering(Boolean(entry?.isIntersecting)));
    seen.observe(links);
    return () => seen.disconnect();
  }, []);

  if (!open || covering || !theme.greeting) return null;

  return (
    <aside className={styles.greeting} aria-label="Greeting">
      <p>{theme.greeting}</p>
      <button
        type="button"
        aria-label="Close greeting"
        onClick={() => {
          setOpen(false);
          try {
            sessionStorage.setItem(DISMISSED_KEY, theme.id);
          } catch {
            // Private browsing can refuse storage; the greeting then returns on the next visit.
          }
        }}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </aside>
  );
}

function readDismissed() {
  try {
    return sessionStorage.getItem(DISMISSED_KEY);
  } catch {
    return null;
  }
}
