import { Funnel_Display, Funnel_Sans } from 'next/font/google';
import type { ReactNode } from 'react';

// Declared here rather than in `src/app/fonts.ts` so only the blog downloads them.
const funnelDisplay = Funnel_Display({ subsets: ['latin'], variable: '--font-funnel-display' });
const funnelSans = Funnel_Sans({ subsets: ['latin'], variable: '--font-funnel-sans' });

export default function BlogLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <div className={`${funnelDisplay.variable} ${funnelSans.variable}`}>{children}</div>;
}
