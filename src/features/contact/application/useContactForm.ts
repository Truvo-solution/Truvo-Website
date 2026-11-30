'use client';
import { useRef, useState } from 'react';
import { contactSchema } from '@/features/contact/domain/contact';
import type { ContactFields, ContactStatus } from '@/features/contact/domain/types';
import type { ContactGateway } from '@/features/contact/domain/ContactGateway';
import { submitContact } from './submitContact';

const initialFields: ContactFields = { name: '', email: '', company: '', service: '', message: '' };

export function useContactForm(gateway: ContactGateway) {
  const [fields, setFields] = useState<ContactFields>(initialFields);
  const [errorMessage, setErrorMessage] = useState('');
  const [status, setStatus] = useState<ContactStatus>('idle');
  const submitting = useRef(false);
  const update = (key: keyof ContactFields, value: string) => {
    if (submitting.current) return;
    setFields((current) => ({ ...current, [key]: value }));
    setStatus('idle');
  };
  const submit = async () => {
    if (submitting.current) return;
    const parsed = contactSchema.safeParse(fields);
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Please check your details.');
      setStatus('error');
      return;
    }
    submitting.current = true;
    setStatus('sending');
    try {
      const result = await submitContact(parsed.data, gateway);
      setStatus(result);
      if (result === 'sent') setFields(initialFields);
    } catch {
      setErrorMessage('We could not send your enquiry. Please try again or email us directly.');
      setStatus('error');
    } finally {
      submitting.current = false;
    }
  };
  return { fields, status, errorMessage, update, submit };
}
