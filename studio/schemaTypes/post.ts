import { defineArrayMember, defineField, defineType } from 'sanity';
import { DocumentTextIcon } from '@sanity/icons';

// A new post opens with this outline, so every article follows the same order.
const outline: [style: string, text: string][] = [
  ['normal', 'Opening: name the reader’s problem in two or three sentences.'],
  ['h2', 'First question the reader has'],
  ['normal', 'Answer it in plain words, with an example from daily business.'],
  ['h2', 'Second question the reader has'],
  ['normal', 'Answer it in plain words.'],
  ['h2', 'Third question the reader has'],
  ['normal', 'Answer it in plain words.'],
  ['h2', 'What to do next'],
  ['normal', 'One clear next step, with a link to the matching service page.'],
];

const outlineBody = () =>
  outline.map(([style, text], index) => ({
    _type: 'block',
    _key: `outline${index}`,
    style,
    markDefs: [],
    children: [{ _type: 'span', _key: `text${index}`, text, marks: [] }],
  }));

export const postType = defineType({
  name: 'post',
  type: 'document',
  icon: DocumentTextIcon,
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      description: 'Say what the reader will learn. Up to about 60 characters shows fully on Google.',
      validation: (rule) => [
        rule.required(),
        rule.max(70).warning('Google may cut titles longer than about 60 characters.'),
      ],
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
      options: {
        list: [
          { title: 'Websites', value: 'Websites' },
          { title: 'Business Systems', value: 'Business Systems' },
          { title: 'Automation', value: 'Automation' },
          { title: 'Software', value: 'Software' },
          { title: 'IT Advice', value: 'IT Advice' },
        ],
        layout: 'radio',
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'readTime',
      type: 'string',
      description: 'Example: 4 min read',
    }),
    defineField({
      name: 'publishedAt',
      type: 'datetime',
      description: 'The date shown on the article. Set it to the day you publish.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'excerpt',
      type: 'text',
      rows: 3,
      description: 'One or two sentences for the blog card and Google. Up to 160 characters.',
      validation: (rule) => [
        rule.required(),
        rule.max(160).warning('Google may cut descriptions longer than 160 characters.'),
      ],
    }),
    defineField({
      name: 'profileImage',
      title: 'Profile Photo',
      description: 'Square image for the blog list (/blog). Use 1200 x 1200 pixels.',
      type: 'image',
      options: { hotspot: true },
      validation: (rule) => rule.required().assetRequired(),
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative Text',
          type: 'string',
          description: 'Describe the picture in a few words.',
          validation: (rule) => rule.required(),
        }),
      ],
    }),
    defineField({
      name: 'mainImage',
      title: 'Cover Image',
      description: 'Wide image at the top of the article. Use 1800 x 1012 pixels.',
      type: 'image',
      options: { hotspot: true },
      validation: (rule) => rule.required().assetRequired(),
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative Text',
          type: 'string',
          description: 'Describe the picture in a few words.',
          validation: (rule) => rule.required(),
        }),
      ],
    }),
    defineField({
      name: 'body',
      type: 'array',
      description: 'Replace every line of the outline with your own text before publishing.',
      initialValue: outlineBody,
      of: [defineArrayMember({ type: 'block' })],
      validation: (rule) => rule.required(),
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
