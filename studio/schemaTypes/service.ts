import { defineArrayMember, defineField, defineType } from 'sanity';
import { TagIcon } from '@sanity/icons';

// Each document edits one of the website's five fixed service pages.
// An empty field keeps the text that is built into the website.
const pages = [
  { title: 'Business automation', value: 'business-automation' },
  { title: 'Management systems', value: 'management-systems' },
  { title: 'Software development', value: 'software-development' },
  { title: 'Website development', value: 'website-development' },
  { title: 'IT solutions', value: 'it-solutions' },
];

const titleAndText = defineArrayMember({
  type: 'object',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'text', type: 'text', rows: 2, validation: (rule) => rule.required() }),
  ],
  preview: { select: { title: 'title', subtitle: 'text' } },
});

const questionAndAnswer = defineArrayMember({
  type: 'object',
  fields: [
    defineField({ name: 'question', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'answer', type: 'text', rows: 3, validation: (rule) => rule.required() }),
  ],
  preview: { select: { title: 'question', subtitle: 'answer' } },
});

export const serviceType = defineType({
  name: 'service',
  title: 'Service page',
  type: 'document',
  icon: TagIcon,
  groups: [
    { name: 'card', title: 'Homepage card', default: true },
    { name: 'page', title: 'Service page' },
    { name: 'google', title: 'Google' },
  ],
  fields: [
    defineField({
      name: 'slug',
      title: 'Which page?',
      type: 'string',
      options: { list: pages },
      group: ['card', 'page', 'google'],
      validation: (rule) => rule.required(),
    }),
    defineField({ name: 'title', title: 'Service name', type: 'string', group: 'card' }),
    defineField({ name: 'description', title: 'Bold line', type: 'string', group: 'card' }),
    defineField({ name: 'detail', title: 'Description', type: 'text', rows: 3, group: 'card' }),
    defineField({
      name: 'tags',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      group: 'card',
      validation: (rule) => rule.max(4).unique(),
    }),
    defineField({ name: 'heading', title: 'Main heading', type: 'string', group: 'page' }),
    defineField({ name: 'intro', title: 'Introduction', type: 'text', rows: 4, group: 'page' }),
    defineField({ name: 'signsTitle', title: 'Signs: heading', type: 'string', group: 'page' }),
    defineField({
      name: 'signs',
      title: 'Signs: list',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      group: 'page',
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: 'buildsTitle',
      title: 'What we do: heading',
      type: 'string',
      group: 'page',
    }),
    defineField({
      name: 'builds',
      title: 'What we do: list',
      type: 'array',
      of: [titleAndText],
      group: 'page',
    }),
    defineField({
      name: 'steps',
      title: 'How we work',
      type: 'array',
      of: [titleAndText],
      group: 'page',
    }),
    defineField({
      name: 'questions',
      title: 'Common questions',
      type: 'array',
      of: [questionAndAnswer],
      group: 'page',
    }),
    defineField({
      name: 'metaTitle',
      title: 'Title on Google',
      type: 'string',
      group: 'google',
      validation: (rule) => rule.max(60).warning('Google may cut titles longer than 60 characters.'),
    }),
    defineField({
      name: 'metaDescription',
      title: 'Description on Google',
      type: 'text',
      rows: 3,
      group: 'google',
      validation: (rule) =>
        rule.max(160).warning('Google may cut descriptions longer than 160 characters.'),
    }),
  ],
  preview: { select: { title: 'title', subtitle: 'slug' } },
});
