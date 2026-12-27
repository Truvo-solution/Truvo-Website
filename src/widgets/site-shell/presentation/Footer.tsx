import { servicePages } from '@/features/services';
import { FooterContent } from '@/widgets/site-shell/presentation/FooterContent';

const serviceLinks = servicePages.map(({ path, service }) => ({
  label: service.title,
  href: path,
}));

export function Footer({ year }: { year: number }) {
  return <FooterContent year={year} serviceLinks={serviceLinks} />;
}
