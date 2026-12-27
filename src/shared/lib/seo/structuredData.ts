import { AppConfig } from '@/shared/config/AppConfig';

type JsonLdNode = Record<string, unknown>;

const absolute = (siteUrl: string, path: string) => `${siteUrl}${path === '/' ? '/' : path}`;
const businessId = (siteUrl: string) => `${siteUrl}/#business`;

/** Structured data needs absolute addresses, so nothing is emitted without a configured domain. */
export function createBusinessData(serviceNames: readonly string[]): JsonLdNode[] {
  const { siteUrl } = AppConfig;
  if (!siteUrl) return [];
  const { city, region, country, countryCode } = AppConfig.location;
  return [
    {
      '@type': 'ProfessionalService',
      '@id': businessId(siteUrl),
      name: AppConfig.businessName,
      alternateName: AppConfig.name,
      url: absolute(siteUrl, '/'),
      description: AppConfig.description,
      email: AppConfig.email,
      logo: `${siteUrl}/assets/truvo-logo-square.png`,
      image: `${siteUrl}/assets/truvo-share.png`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: city,
        addressRegion: region,
        addressCountry: countryCode,
      },
      areaServed: [
        { '@type': 'City', name: city },
        { '@type': 'Country', name: country },
      ],
      sameAs: AppConfig.socialProfiles.map(({ href }) => href),
      knowsAbout: serviceNames,
    },
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      name: AppConfig.name,
      alternateName: AppConfig.businessName,
      url: absolute(siteUrl, '/'),
      publisher: { '@id': businessId(siteUrl) },
    },
  ];
}

export function createBreadcrumbData(
  trail: ReadonlyArray<{ name: string; path: string }>,
): JsonLdNode[] {
  const { siteUrl } = AppConfig;
  if (!siteUrl) return [];
  return [
    {
      '@type': 'BreadcrumbList',
      itemListElement: trail.map(({ name, path }, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name,
        item: absolute(siteUrl, path),
      })),
    },
  ];
}

export function createServiceData(service: {
  name: string;
  description: string;
  path: string;
}): JsonLdNode[] {
  const { siteUrl } = AppConfig;
  if (!siteUrl) return [];
  return [
    {
      '@type': 'Service',
      name: service.name,
      description: service.description,
      url: absolute(siteUrl, service.path),
      provider: {
        '@type': 'ProfessionalService',
        '@id': businessId(siteUrl),
        name: AppConfig.businessName,
        url: absolute(siteUrl, '/'),
      },
      areaServed: { '@type': 'Country', name: AppConfig.location.country },
    },
  ];
}

export function createArticleData(article: {
  title: string;
  description: string;
  path: string;
  image?: string;
  publishedAt?: string;
}): JsonLdNode[] {
  const { siteUrl } = AppConfig;
  if (!siteUrl) return [];
  const organization = {
    '@type': 'Organization',
    '@id': businessId(siteUrl),
    name: AppConfig.businessName,
    url: absolute(siteUrl, '/'),
  };
  return [
    {
      '@type': 'BlogPosting',
      headline: article.title,
      description: article.description,
      mainEntityOfPage: absolute(siteUrl, article.path),
      ...(article.image ? { image: article.image } : {}),
      ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
      author: organization,
      publisher: organization,
    },
  ];
}
