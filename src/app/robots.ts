import { AppConfig } from '@/shared/config/AppConfig';
import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = AppConfig.siteUrl;

  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: '/api/' },
      // Gemini reported an opt-out although the rule above already allows it.
      // A named group does not inherit from "*", so it repeats the /api/ rule.
      { userAgent: 'Google-Extended', allow: '/', disallow: '/api/' },
    ],
    ...(siteUrl ? { sitemap: `${siteUrl}/sitemap.xml` } : {}),
  };
}
