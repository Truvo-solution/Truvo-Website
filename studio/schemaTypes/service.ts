import { defineArrayMember, defineField, defineType } from 'sanity';
import { TagIcon } from '@sanity/icons';

export const serviceType = defineType({
  name: 'service',
  type: 'document',
  icon: TagIcon,
  fields: [
    defineField({
      name: 'name',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: { source: 'name', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'summary',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'deliverables',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
    }),
    defineField({
      name: 'order',
      type: 'number',
      initialValue: 1,
    }),
  ],
  preview: {
    select: { title: 'name', subtitle: 'summary' },
  },
});
