import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getServicePages,
  sanityServiceSource,
  servicePages,
  ServicePageView,
} from '@/features/services';
import { AppConfig } from '@/shared/config/AppConfig';
import { JsonLd } from '@/shared/lib/seo/JsonLd';
import { createPageMetadata } from '@/shared/lib/seo/metadata';
import { createBreadcrumbData, createServiceData } from '@/shared/lib/seo/structuredData';
import { Footer, Header } from '@/widgets/site-shell';

export const dynamicParams = false;

// Text edited in Sanity appears without a redeploy.
export const revalidate = 60;

interface ServiceRouteProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return servicePages.map(({ service }) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: ServiceRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const pages = await getServicePages(sanityServiceSource);
  const page = pages.find(({ service }) => service.slug === slug);
  if (!page) return {};
  return createPageMetadata({
    title: page.metaTitle,
    description: page.metaDescription,
    path: page.path,
  });
}

export default async function ServiceRoute({ params }: ServiceRouteProps) {
  const { slug } = await params;
  const pages = await getServicePages(sanityServiceSource);
  const page = pages.find(({ service }) => service.slug === slug);
  if (!page) notFound();

  return (
    <>
      <JsonLd
        data={[
          ...createServiceData({
            name: page.service.title,
            description: page.metaDescription,
            path: page.path,
          }),
          ...createBreadcrumbData([
            { name: 'Home', path: '/' },
            { name: page.service.title, path: page.path },
          ]),
        ]}
      />
      <Header />
      <main id="main">
        <ServicePageView page={page} otherPages={pages.filter((other) => other !== page)} />
      </main>
      <Footer year={AppConfig.copyrightYear} />
    </>
  );
}
