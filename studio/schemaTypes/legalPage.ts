import { defineArrayMember, defineField, defineType } from 'sanity';
import { DocumentTextIcon } from '@sanity/icons';

export const legalPageType = defineType({
  name: 'legalPage',
  title: 'Legal page',
  type: 'document',
  icon: DocumentTextIcon,
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'page',
      title: 'Page on the website',
      type: 'string',
      description: 'Keep one document for each page.',
      options: {
        list: [
          { title: 'Privacy Policy (/privacy-policy)', value: 'privacy-policy' },
          { title: 'Terms and Conditions (/terms-and-conditions)', value: 'terms-and-conditions' },
        ],
        layout: 'radio',
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'updatedAt',
      title: 'Last updated',
      type: 'date',
      description: 'Shown on the page. Change it whenever you change the text.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'intro',
      title: 'Introduction',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'metaDescription',
      title: 'Google description',
      type: 'text',
      rows: 2,
      description: 'Up to 160 characters.',
      validation: (rule) => [
        rule.required(),
        rule.max(160).warning('Google may cut descriptions longer than 160 characters.'),
      ],
    }),
    defineField({
      name: 'body',
      title: 'Text',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [
            { title: 'Normal', value: 'normal' },
            { title: 'Heading', value: 'h2' },
            { title: 'Small heading', value: 'h3' },
          ],
        }),
      ],
      validation: (rule) => rule.required(),
    }),
  ],
  preview: { select: { title: 'title', subtitle: 'updatedAt' } },
});
