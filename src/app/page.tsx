import type { Metadata } from 'next';
import { servicePages } from '@/features/services';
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

export default function HomePage() {
  return (
    <>
      <JsonLd data={createBusinessData(servicePages.map(({ service }) => service.title))} />
      <Homepage />
    </>
  );
}
