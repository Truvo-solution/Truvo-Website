import { defineField, defineType } from 'sanity';
import { HelpCircleIcon } from '@sanity/icons';

export const faqType = defineType({
  name: 'faq',
  type: 'document',
  icon: HelpCircleIcon,
  fields: [
    defineField({
      name: 'question',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'answer',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'order',
      type: 'number',
      initialValue: 1,
    }),
  ],
  preview: {
    select: { title: 'question', subtitle: 'answer' },
  },
});
