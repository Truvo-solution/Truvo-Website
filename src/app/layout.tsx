import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@/shared/styles/globals.css';
import { siteFonts } from '@/app/fonts';
import { AppConfig } from '@/shared/config/AppConfig';

export const metadata: Metadata = {
  // Canonical and sharing details belong to each page; a shared one would point every page home.
  ...(AppConfig.siteUrl ? { metadataBase: new URL(AppConfig.siteUrl) } : {}),
  title: AppConfig.title,
  description: AppConfig.description,
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#000000',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={siteFonts}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
