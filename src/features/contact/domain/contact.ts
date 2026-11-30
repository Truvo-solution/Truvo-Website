import { z } from 'zod';

export const contactServices = [
  'Brand strategy',
  'Creative & content',
  'Performance marketing',
  'Website & funnel design',
  'Full-funnel partnership',
  'Not sure yet',
] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name.').max(100),
  email: z.email('Please enter a valid email address.').max(254),
  company: z.string().trim().max(200),
  service: z.enum(['', ...contactServices]),
  message: z.string().trim().min(1, 'Please describe your project.').max(5000),
});
