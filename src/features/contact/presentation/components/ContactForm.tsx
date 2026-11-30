'use client';
import { env } from '@/shared/config/env';
import { useContactForm } from '@/features/contact/application/useContactForm';
import { createHttpContactGateway } from '@/features/contact/infrastructure/httpContactGateway';
import { ContactFormView } from './ContactFormView';
export function ContactForm() {
  const controller = useContactForm(createHttpContactGateway(env.NEXT_PUBLIC_CONTACT_ENDPOINT));
  return <ContactFormView {...controller} />;
}
