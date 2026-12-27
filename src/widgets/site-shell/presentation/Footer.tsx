import { getServicePages, sanityServiceSource } from '@/features/services';
import { FooterContent } from '@/widgets/site-shell/presentation/FooterContent';

export async function Footer({ year }: { year: number }) {
  const pages = await getServicePages(sanityServiceSource);
  const serviceLinks = pages.map(({ path, service }) => ({ label: service.title, href: path }));
  return <FooterContent year={year} serviceLinks={serviceLinks} />;
}
