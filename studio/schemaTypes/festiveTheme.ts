import { SparklesIcon } from '@sanity/icons';
import { defineField, defineType } from 'sanity';

const styles = [
  { title: 'Christmas and New Year (snow, Santa hat)', value: 'snow' },
  { title: 'Pongal (marigold petals, pongal pot)', value: 'pongal' },
  { title: 'Deepavali (golden sparks, oil lamp)', value: 'deepavali' },
  { title: 'Vesak (Illuminated Lanterns, Lotus Petals & Bodhi Leaves)', value: 'vesak' },
  { title: 'Greeting only', value: 'greeting' },
];

export const festiveThemeType = defineType({
  name: 'festiveTheme',
  title: 'Festive theme',
  type: 'document',
  icon: SparklesIcon,
  fields: [
    defineField({
      name: 'name',
      type: 'string',
      description: 'Only you see this. Example: Pongal 2027',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'enabled',
      title: 'Turned on',
      type: 'boolean',
      description: 'Turn off and publish to remove the theme from the website at any time.',
      initialValue: true,
    }),
    defineField({
      name: 'style',
      type: 'string',
      options: { list: styles, layout: 'radio' },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'startDate',
      title: 'First day',
      type: 'date',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'endDate',
      title: 'Last day',
      type: 'date',
      description: 'The theme disappears by itself after this day (Sri Lanka time).',
      validation: (rule) => rule.required().min(rule.valueOfField('startDate')),
    }),
    defineField({
      name: 'greeting',
      type: 'string',
      description: 'A short message in the corner. Leave empty for no message.',
      validation: (rule) => rule.max(80),
    }),
    defineField({
      name: 'bannerText',
      title: 'Top announcement banner text',
      type: 'string',
      description:
        'Custom text shown in the top festive announcement banner above the navbar. Leave empty to use the festival default (e.g. "MERRY CHRISTMAS & HAPPY NEW YEAR", "HAPPY THAI PONGAL", "HAPPY DIWALI", "HAPPY VESAK").',
      hidden: ({ document }) => !document?.style || document.style === 'greeting',
      validation: (rule) => rule.max(80),
    }),
  ],
  orderings: [
    { title: 'First day', name: 'startDate', by: [{ field: 'startDate', direction: 'desc' }] },
  ],
  preview: {
    select: { title: 'name', enabled: 'enabled', start: 'startDate', end: 'endDate' },
    prepare: ({ title, enabled, start, end }) => ({
      title,
      subtitle: `${enabled ? 'On' : 'Off'}: ${start ?? '?'} to ${end ?? '?'}`,
    }),
  },
});
