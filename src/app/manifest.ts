import type { MetadataRoute } from 'next';
import { AppConfig } from '@/shared/config/AppConfig';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: AppConfig.businessName,
    short_name: AppConfig.name,
    description: AppConfig.description,
    start_url: '/',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#FA3002',
    icons: [
      {
        src: '/favicon-48x48.png',
        sizes: '48x48',
        type: 'image/png',
      },
      {
        src: '/favicon-96x96.png',
        sizes: '96x96',
        type: 'image/png',
      },
      {
        src: '/favicon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/assets/truvo-logo-square.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
