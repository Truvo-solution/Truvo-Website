import { AppConfig } from '@/shared/config/AppConfig';
import { ContactBookingFlow } from '@/features/contact/presentation/components/ContactBookingFlow';

export function ContactSection() {
  return <ContactBookingFlow email={AppConfig.email} />;
}
