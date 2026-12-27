import type { Metadata } from 'next';
import { getFaqs, sanityFaqSource } from '@/features/faq';
import { getServicePages, sanityServiceSource } from '@/features/services';
import { AppConfig } from '@/shared/config/AppConfig';
import { JsonLd } from '@/shared/lib/seo/JsonLd';
import { createPageMetadata } from '@/shared/lib/seo/metadata';
import { createBusinessData } from '@/shared/lib/seo/structuredData';
import { Homepage } from '@/widgets/homepage';

export const metadata: Metadata = createPageMetadata({
  title: AppConfig.title,
  description: AppConfig.description,
  path: '/',
});

// Text edited in Sanity appears without a redeploy.
export const revalidate = 60;

export default async function HomePage() {
  const [pages, faqs] = await Promise.all([
    getServicePages(sanityServiceSource),
    getFaqs(sanityFaqSource),
  ]);
  const services = pages.map(({ service }) => service);

  return (
    <>
      <JsonLd data={createBusinessData(services.map(({ title }) => title))} />
      <Homepage services={services} faqs={faqs} />
    </>
  );
}
