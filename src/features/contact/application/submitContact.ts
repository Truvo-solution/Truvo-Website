import { contactSchema } from '@/features/contact/domain/contact';
import type { ContactFields } from '@/features/contact/domain/types';
import type { ContactGateway } from '@/features/contact/domain/ContactGateway';

export async function submitContact(fields: ContactFields, gateway: ContactGateway) {
  return gateway.deliver(contactSchema.parse(fields));
}
