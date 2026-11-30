import type { ContactFields } from './types';

export type ContactDeliveryResult = 'sent' | 'preview';
export interface ContactGateway {
  deliver(fields: ContactFields): Promise<ContactDeliveryResult>;
}
