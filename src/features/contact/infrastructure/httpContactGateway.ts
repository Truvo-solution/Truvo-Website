import type { ContactGateway } from '@/features/contact/domain/ContactGateway';
export const CONTACT_TIMEOUT_MS = 15000;
export function createHttpContactGateway(endpoint?: string): ContactGateway {
  return {
    async deliver(fields) {
      if (!endpoint) return 'preview';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, source: 'Nexus Lab website' }),
        signal: AbortSignal.timeout(CONTACT_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error('Enquiry delivery failed.');
      return 'sent';
    },
  };
}
