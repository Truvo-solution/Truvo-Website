export type Service = {
  number: string;
  title: string;
  description: string;
  detail: string;
  tags: string[];
};

export const services: Service[] = [
  {
    number: '01',
    title: 'Brand strategy',
    description: 'Find the sharpest expression of what makes your business matter.',
    detail:
      'We turn audience insight, business ambition and market context into a clear position your whole marketing ecosystem can build from.',
    tags: ['Positioning', 'Messaging', 'Brand direction'],
  },
  {
    number: '02',
    title: 'Creative & content',
    description: 'Make the right people stop, look, feel and remember.',
    detail:
      'From campaign platforms to always-on content, we create purposeful ideas and assets that give your brand a consistent point of view.',
    tags: ['Creative direction', 'Social content', 'Campaigns'],
  },
  {
    number: '03',
    title: 'Performance marketing',
    description: 'Put sharper thinking behind every click, view and conversion.',
    detail:
      'We plan, launch and improve paid media with a focus on the audience, the offer, the creative and the business outcome—not vanity metrics.',
    tags: ['Paid media', 'Testing', 'Optimisation'],
  },
  {
    number: '04',
    title: 'Website & funnel design',
    description: 'Turn attention into a clear next step for your customer.',
    detail:
      'We shape digital journeys, landing pages and conversion experiences that make it easier for people to understand your value and take action.',
    tags: ['Web design', 'Landing pages', 'CRO'],
  },
];
