export type Service = {
  number: string;
  slug:
    | 'business-automation'
    | 'management-systems'
    | 'software-development'
    | 'website-development'
    | 'it-solutions';
  title: string;
  description: string;
  detail: string;
  tags: string[];
};

export const services: Service[] = [
  {
    number: '01',
    slug: 'business-automation',
    title: 'Business automation',
    description: 'Let the repetitive work run itself.',
    detail:
      'We find the tasks your team repeats by hand, such as data entry, reminders and reports. Then we build automations that handle them and connect your tools where possible.',
    tags: ['Reminders', 'Reports', 'Connected tools'],
  },
  {
    number: '02',
    slug: 'management-systems',
    title: 'Management systems',
    description: 'See and run your business from one place.',
    detail:
      'We build systems that bring stock, sales, staff and customer records together, so you can stop chasing spreadsheets and paper.',
    tags: ['Inventory', 'Sales', 'Staff', 'Customers'],
  },
  {
    number: '03',
    slug: 'software-development',
    title: 'Software development',
    description: 'Software made for the way you work.',
    detail:
      'When ready-made tools do not fit, we design and build custom software, web apps and mobile apps around your process, your team and your customers.',
    tags: ['Custom software', 'Web apps', 'Mobile apps'],
  },
  {
    number: '04',
    slug: 'website-development',
    title: 'Website development',
    description: 'A website that explains what you do and brings enquiries.',
    detail:
      'We design and build fast, clear websites that work well on every screen, with booking or enquiry forms so customers can reach you easily.',
    tags: ['Business websites', 'Landing pages', 'Booking'],
  },
  {
    number: '05',
    slug: 'it-solutions',
    title: 'IT solutions',
    description: 'Bring us the problem. We will find the right technology.',
    detail:
      'Not sure what you need? We look at how your business works today, recommend a practical option and help you set it up.',
    tags: ['Advice', 'Planning', 'Setup'],
  },
];
