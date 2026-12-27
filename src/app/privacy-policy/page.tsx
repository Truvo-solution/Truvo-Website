import { createLegalMetadata, LegalView } from '@/widgets/site-shell';

// Text edited in Sanity appears without a redeploy.
export const revalidate = 60;

export const generateMetadata = () => createLegalMetadata('privacy-policy');

export default function PrivacyPolicyPage() {
  return <LegalView slug="privacy-policy" />;
}
