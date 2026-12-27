import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getServicePage, servicePages, ServicePageView } from '@/features/services';
import { AppConfig } from '@/shared/config/AppConfig';
import { JsonLd } from '@/shared/lib/seo/JsonLd';
import { createPageMetadata } from '@/shared/lib/seo/metadata';
import { createBreadcrumbData, createServiceData } from '@/shared/lib/seo/structuredData';
import { Footer, Header } from '@/widgets/site-shell';

export const dynamicParams = false;

interface ServiceRouteProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return servicePages.map(({ service }) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: ServiceRouteProps): Promise<Metadata> {
  const page = getServicePage((await params).slug);
  if (!page) return {};
  return createPageMetadata({
    title: page.metaTitle,
    description: page.metaDescription,
    path: page.path,
  });
}

export default async function ServiceRoute({ params }: ServiceRouteProps) {
  const page = getServicePage((await params).slug);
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
        <ServicePageView page={page} />
      </main>
      <Footer year={AppConfig.copyrightYear} />
    </>
  );
}
