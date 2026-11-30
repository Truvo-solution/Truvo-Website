import { AppConfig } from '@/shared/config/AppConfig';
import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = AppConfig.siteUrl;
  if (!siteUrl) return [];

  return [
    {
      url: `${siteUrl}/`,
      changeFrequency: 'monthly',
      priority: 1,
    },
  ];
}
