import { createLegalMetadata, LegalView } from '@/widgets/site-shell';

// Text edited in Sanity appears without a redeploy.
export const revalidate = 60;

export const generateMetadata = () => createLegalMetadata('terms-and-conditions');

export default function TermsPage() {
  return <LegalView slug="terms-and-conditions" />;
}
