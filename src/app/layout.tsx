import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@/shared/styles/globals.css';
import { siteFonts } from '@/app/fonts';
import {
  DeepavaliAnnouncementBar,
  FestiveAnnouncementBar,
  FestiveLayer,
  getFestiveTheme,
  PongalAnnouncementBar,
  sanityFestiveSource,
  VesakAnnouncementBar,
} from '@/features/festive';
import { AppConfig } from '@/shared/config/AppConfig';

export const metadata: Metadata = {
  // Canonical and sharing details belong to each page; a shared one would point every page home.
  ...(AppConfig.siteUrl ? { metadataBase: new URL(AppConfig.siteUrl) } : {}),
  title: AppConfig.title,
  description: AppConfig.description,
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: '/favicon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    shortcut: [{ url: '/favicon.ico' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#000000',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const festiveTheme = await getFestiveTheme(sanityFestiveSource);
  return (
    <html lang="en" className={siteFonts}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {festiveTheme?.style === 'snow' && (
          <FestiveAnnouncementBar message={festiveTheme.bannerText} />
        )}
        {festiveTheme?.style === 'pongal' && (
          <PongalAnnouncementBar message={festiveTheme.bannerText} />
        )}
        {festiveTheme?.style === 'deepavali' && (
          <DeepavaliAnnouncementBar message={festiveTheme.bannerText} />
        )}
        {festiveTheme?.style === 'vesak' && (
          <VesakAnnouncementBar message={festiveTheme.bannerText} />
        )}
        {children}
        {festiveTheme && <FestiveLayer theme={festiveTheme} />}
      </body>
    </html>
  );
}
