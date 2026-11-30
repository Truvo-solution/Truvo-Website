import type { z } from 'zod';
import type { contactSchema } from '@/features/contact/domain/contact';

export type ContactFields = z.infer<typeof contactSchema>;
export type ContactStatus = 'idle' | 'sending' | 'sent' | 'preview' | 'error';
