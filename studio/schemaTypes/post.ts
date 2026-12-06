import { defineArrayMember, defineField, defineType } from 'sanity';
import { DocumentTextIcon } from '@sanity/icons';

export const postType = defineType({
  name: 'post',
  type: 'document',
  icon: DocumentTextIcon,
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'category',
      type: 'string',
      initialValue: 'Brand Strategy',
      options: {
        list: [
          { title: 'Brand Strategy', value: 'Brand Strategy' },
          { title: 'Creative Systems', value: 'Creative Systems' },
          { title: 'Digital Growth', value: 'Digital Growth' },
          { title: 'Performance Marketing', value: 'Performance Marketing' },
        ],
        layout: 'radio',
      },
    }),
    defineField({
      name: 'readTime',
      type: 'string',
      description: 'Example: 4 min read',
    }),
    defineField({
      name: 'publishedAt',
      type: 'datetime',
    }),
    defineField({
      name: 'excerpt',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'profileImage',
      title: 'Profile Photo',
      description: 'Square card image shown on the main Blog listing page (/blog).',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative Text',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'mainImage',
      title: 'Cover Image',
      description: 'Wide hero image shown inside the full blog detail page (/blog/[slug]).',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative Text',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'body',
      type: 'array',
      of: [defineArrayMember({ type: 'block' })],
    }),
  ],
  preview: {
    select: {
      title: 'title',
      subtitle: 'category',
      profileMedia: 'profileImage',
      coverMedia: 'mainImage',
    },
    prepare({ title, subtitle, profileMedia, coverMedia }) {
      return {
        title,
        subtitle,
        media: profileMedia || coverMedia,
      };
    },
  },
});
