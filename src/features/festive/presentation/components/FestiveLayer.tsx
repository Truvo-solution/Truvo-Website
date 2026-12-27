'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { isThemeActive, type FestiveTheme } from '@/features/festive/domain/festiveTheme';

const FestiveDecorations = dynamic(
  () => import('./FestiveDecorations').then((module) => module.FestiveDecorations),
  { ssr: false },
);

/** Downloads the decorations only after the page itself has finished loading. */
export function FestiveLayer({ theme }: { theme: FestiveTheme }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      timer = setTimeout(() => {
        // A cached page can outlive the last day, so the visitor's clock decides too.
        if (isThemeActive(theme, new Date())) setReady(true);
      }, 1200);
    };
    if (document.readyState === 'complete') show();
    else window.addEventListener('load', show, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('load', show);
    };
  }, [theme]);

  return ready ? <FestiveDecorations theme={theme} /> : null;
}
