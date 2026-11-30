import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@/shared/styles/globals.css';
import { AppConfig } from '@/shared/config/AppConfig';

export const metadata: Metadata = {
  ...(AppConfig.siteUrl
    ? { metadataBase: new URL(AppConfig.siteUrl), alternates: { canonical: '/' } }
    : {}),
  title: AppConfig.title,
  description:
    'Nexus Lab is a modern marketing agency connecting brand strategy, creative, performance marketing and digital experiences to move ambitious brands forward.',
  openGraph: {
    title: 'Nexus Lab — Strategy. Creativity. Growth.',
    description: 'A connected marketing partner for ambitious brands.',
    type: 'website',
  },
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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
