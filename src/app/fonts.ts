import { DM_Sans, Manrope } from 'next/font/google';

// Downloaded at build time and served from our own domain, so text never waits for another server.
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' });

export const siteFonts = `${dmSans.variable} ${manrope.variable}`;
