import { defineField, defineType } from 'sanity';
import { UserIcon } from '@sanity/icons';

export const testimonialType = defineType({
  name: 'testimonial',
  type: 'document',
  icon: UserIcon,
  fields: [
    defineField({
      name: 'quote',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'authorName',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'authorRole',
      type: 'string',
    }),
    defineField({
      name: 'company',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'approvalStatus',
      type: 'string',
      initialValue: 'draft',
      options: {
        list: [
          { title: 'Draft', value: 'draft' },
          { title: 'Approved', value: 'approved' },
          { title: 'Archived', value: 'archived' },
        ],
        layout: 'radio',
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'publicationPermission',
      type: 'string',
      initialValue: 'pending',
      options: {
        list: [
          { title: 'Pending Permission', value: 'pending' },
          { title: 'Permission Granted', value: 'granted' },
        ],
        layout: 'radio',
      },
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { title: 'authorName', subtitle: 'company' },
  },
});
