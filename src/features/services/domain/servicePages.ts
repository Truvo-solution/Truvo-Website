import { services, type Service } from './services';

export interface ServicePageContent {
  metaTitle: string;
  metaDescription: string;
  heading: string;
  intro: string;
  signsTitle: string;
  signs: readonly string[];
  buildsTitle: string;
  builds: ReadonlyArray<{ title: string; text: string }>;
  steps: ReadonlyArray<{ title: string; text: string }>;
  questions: ReadonlyArray<{ question: string; answer: string }>;
}

export interface ServicePage extends ServicePageContent {
  service: Service;
  path: string;
}

const content: Record<Service['slug'], ServicePageContent> = {
  'business-automation': {
    metaTitle: 'Business Automation Services in Sri Lanka | Truvo',
    metaDescription:
      'Stop repeating the same work by hand. Truvo, an IT company in Jaffna, Sri Lanka, automates data entry, reminders, reports and the links between your tools.',
    heading: 'Business automation for companies in Sri Lanka',
    intro:
      'Copying numbers between sheets, sending the same reminders and preparing the same report every week takes hours. We turn that repeated work into steps that run by themselves, so your team can spend the time on customers.',
    signsTitle: 'Automation helps when',
    signs: [
      'the same information is typed into more than one place',
      'someone has to remember to send reminders or follow-ups',
      'reports take hours to put together by hand',
      'small copying mistakes cause bigger problems later',
    ],
    buildsTitle: 'What we can automate',
    builds: [
      {
        title: 'Data entry',
        text: 'Information entered once moves to the sheets and systems that need it.',
      },
      {
        title: 'Reminders and messages',
        text: 'Payment, appointment and follow-up reminders go out on time without anyone remembering.',
      },
      {
        title: 'Reports',
        text: 'Daily, weekly or monthly numbers are collected and ready when you need them.',
      },
      {
        title: 'Connections between tools',
        text: 'Where your current software allows it, we link it so the tools share information.',
      },
    ],
    steps: [
      {
        title: 'Understand',
        text: 'You show us the task as your team does it today, including the exceptions.',
      },
      {
        title: 'Plan',
        text: 'We tell you which steps can run by themselves and which still need a person.',
      },
      {
        title: 'Build',
        text: 'We set up the automation and test it with your real cases before you rely on it.',
      },
      {
        title: 'Support',
        text: 'We show your team what runs, what to check and what to do when something changes.',
      },
    ],
    questions: [
      {
        question: 'Do we have to replace the software we use now?',
        answer:
          'Not always. We first check what your current tools allow. If they can be connected, we build around them.',
      },
      {
        question: 'Where should we start?',
        answer:
          'With one task that is repeated often and follows clear rules. It is easier to test, and you can judge the result before automating more.',
      },
      {
        question: 'What happens when an automation fails?',
        answer:
          'We plan for it from the start. The right person gets a message, and your team knows how to do the step by hand until it is fixed.',
      },
      {
        question: 'Is automation only for large companies?',
        answer:
          'No. A small team often feels the difference first, because the same few people do the daily work and the paperwork.',
      },
    ],
  },
  'management-systems': {
    metaTitle: 'Inventory & Business Management Systems, Sri Lanka | Truvo',
    metaDescription:
      'Inventory, sales, staff and customer records in one system built around your business. Truvo builds management systems in Jaffna, Sri Lanka.',
    heading: 'Inventory and management systems for businesses in Sri Lanka',
    intro:
      'When stock is in one book, sales in another and staff records in a spreadsheet, nobody sees the full picture. We build one system that keeps these records together and shows you what is happening in the business.',
    signsTitle: 'A management system helps when',
    signs: [
      'you are not sure how much stock you really have',
      'records are spread over paper, chats and spreadsheets',
      'you must be there in person to know how the day went',
      'different staff members have different versions of the same record',
    ],
    buildsTitle: 'What the system can include',
    builds: [
      {
        title: 'Inventory',
        text: 'Track items coming in and going out, and see what is running low.',
      },
      {
        title: 'Sales and invoices',
        text: 'Record sales, prepare invoices and see what is still to be paid.',
      },
      {
        title: 'Staff',
        text: 'Keep staff details, attendance and tasks together, with the right access for each role.',
      },
      {
        title: 'Customers',
        text: 'Find a customer’s details and history without searching through old messages.',
      },
    ],
    steps: [
      {
        title: 'Understand',
        text: 'We look at the books, sheets and forms you use now and who fills them in.',
      },
      {
        title: 'Plan',
        text: 'You get a clear list of screens, records and access for each role before we build.',
      },
      {
        title: 'Build',
        text: 'We build one part at a time, so your team can try it and tell us what to change.',
      },
      {
        title: 'Support',
        text: 'We help move your records in and show your staff how to use the system.',
      },
    ],
    questions: [
      {
        question: 'Can we start with only one part, such as inventory?',
        answer:
          'Yes. We can begin with the part you need most and plan the system so other parts can be added later.',
      },
      {
        question: 'Can our existing spreadsheets be moved in?',
        answer:
          'Usually, if the records are in a consistent format. We look at your files first and tell you what can be moved and what needs cleaning up.',
      },
      {
        question: 'Can each staff member see only their own part?',
        answer: 'Yes. We decide together who can see, add and change each type of record.',
      },
      {
        question: 'Can we use it on a phone?',
        answer:
          'Yes, when it is built to run in the browser. We design the screens your team uses most for the devices they really have.',
      },
    ],
  },
  'software-development': {
    metaTitle: 'Custom Software Development in Jaffna, Sri Lanka | Truvo',
    metaDescription:
      'Custom software, web apps, mobile apps and dashboards built around the way you work. Truvo is a software development company in Jaffna, Sri Lanka.',
    heading: 'Custom software development in Jaffna, Sri Lanka',
    intro:
      'Ready-made software makes you change the way you work to fit it. When that costs more than it saves, we design and build software around your process, your team and your customers.',
    signsTitle: 'Custom software makes sense when',
    signs: [
      'you pay for a tool but still do half the work outside it',
      'your process is different from what ready-made software expects',
      'you want to offer customers an online service of your own',
      'several tools do one job between them and none does it well',
    ],
    buildsTitle: 'What we build',
    builds: [
      {
        title: 'Web applications',
        text: 'Software that opens in the browser, so your team can use it on a computer, tablet or phone.',
      },
      {
        title: 'Mobile apps',
        text: 'An app on the phones of your customers or your team, for things they do often.',
      },
      {
        title: 'Internal tools',
        text: 'Simple screens for the exact steps your team follows every day.',
      },
      {
        title: 'Dashboards',
        text: 'The numbers you check most, in one clear view.',
      },
      {
        title: 'Customer portals',
        text: 'A place where your customers can sign in, make requests and follow their progress.',
      },
    ],
    steps: [
      {
        title: 'Understand',
        text: 'We learn how the work is done today, who does it and where time is lost.',
      },
      {
        title: 'Plan',
        text: 'You get a clear description of what the first version does and what can wait.',
      },
      {
        title: 'Build',
        text: 'We build in small steps and show you working screens, not only drawings.',
      },
      {
        title: 'Support',
        text: 'We help your team start using it and stay in touch after launch.',
      },
    ],
    questions: [
      {
        question: 'Is ready-made software sometimes the better choice?',
        answer:
          'Yes. If an existing product does the job well at a fair price, we will tell you so before you spend money on custom work.',
      },
      {
        question: 'Will we see the software before it is finished?',
        answer:
          'Yes. We build step by step and show you the progress, so changes can be made early.',
      },
      {
        question: 'Do we need a mobile app or is a web app enough?',
        answer:
          'A web app is enough for many businesses and is easier to update. A mobile app makes sense when people use it often or need it on their phone while moving around. We help you choose before anything is built.',
      },
      {
        question: 'How long does custom software take?',
        answer:
          'It depends on how much the first version has to do. We suggest starting small, and you get a timeline together with the plan.',
      },
    ],
  },
  'website-development': {
    metaTitle: 'Website Development Company in Jaffna, Sri Lanka | Truvo',
    metaDescription:
      'Looking for a website development company in Jaffna? Truvo designs and builds fast, clear business websites that work on every screen and bring enquiries.',
    heading: 'Website development company in Jaffna, Sri Lanka',
    intro:
      'Your website is often the first place a customer checks before calling you. We design and build websites that explain what you do in a few seconds, work well on a phone and make it easy to get in touch.',
    signsTitle: 'It is time for a new website when',
    signs: [
      'customers can only find you on social media',
      'your current site is slow or hard to read on a phone',
      'people visit but do not call, message or book',
      'you cannot update the site without calling someone',
    ],
    buildsTitle: 'What we build',
    builds: [
      {
        title: 'Business websites',
        text: 'Your services, your story and your contact details, set out clearly.',
      },
      {
        title: 'Landing pages',
        text: 'One focused page for a single service, offer or event.',
      },
      {
        title: 'Booking and enquiry forms',
        text: 'Visitors can book a time or send a request straight from the page.',
      },
      {
        title: 'Search basics',
        text: 'Page titles, descriptions, speed and structure prepared so Google can understand the site.',
      },
    ],
    steps: [
      {
        title: 'Understand',
        text: 'We ask who your customers are, what they look for and what they should do next.',
      },
      {
        title: 'Plan',
        text: 'You get a list of pages, what each one says and a timeline.',
      },
      {
        title: 'Build',
        text: 'We design and build the pages and show you the progress on a phone and a computer.',
      },
      {
        title: 'Support',
        text: 'We put the site live, check the forms and show you how things work.',
      },
    ],
    questions: [
      {
        question: 'How much does a website cost in Sri Lanka?',
        answer:
          'It depends on the number of pages, the design and features such as booking. Tell us what you need and we send a quotation before any work starts.',
      },
      {
        question: 'Do we need to be in Jaffna to work with you?',
        answer:
          'No. We are based in Jaffna, but calls, designs and progress can all be shared online.',
      },
      {
        question: 'How long does it take to build a website?',
        answer:
          'It depends on the number of pages and how soon the text and photos are ready. You get a timeline together with the plan.',
      },
      {
        question: 'What do you need from us to start?',
        answer:
          'A short description of your business, your contact details and any logo, photos or text you already have. If something is missing, we tell you what to prepare.',
      },
      {
        question: 'Will our website appear on Google?',
        answer:
          'We prepare the pages so Google can read and understand them. Nobody can promise a position, because that also depends on your competitors, your reviews and how long the site has been online.',
      },
    ],
  },
  'it-solutions': {
    metaTitle: 'IT Solutions Company in Jaffna, Sri Lanka | Truvo',
    metaDescription:
      'Not sure which technology your business needs? Truvo, an IT company in Jaffna, Sri Lanka, looks at the problem, recommends a practical option and sets it up.',
    heading: 'IT solutions company in Jaffna, Sri Lanka',
    intro:
      'You do not need to know what to ask for. Tell us what slows your business down. We look at how you work today, explain the options in plain words and help you set up the one that fits.',
    signsTitle: 'Talk to us when',
    signs: [
      'you know the problem but not the solution',
      'you are choosing between several tools or quotations',
      'your team has outgrown paper or spreadsheets',
      'a system you already have is not being used properly',
    ],
    buildsTitle: 'How we help',
    builds: [
      {
        title: 'Review',
        text: 'We go through your current tools and daily steps and find what costs the most time.',
      },
      {
        title: 'Advice',
        text: 'You get a clear recommendation with the reasons, not a list of technical terms.',
      },
      {
        title: 'Planning',
        text: 'We put the work in a sensible order, so the most useful part comes first.',
      },
      {
        title: 'Setup',
        text: 'We help you set up the chosen solution and show your team how to use it.',
      },
    ],
    steps: [
      {
        title: 'Understand',
        text: 'You describe the problem. We ask questions until we can explain it back to you.',
      },
      {
        title: 'Plan',
        text: 'We compare the practical options, with the good and bad sides of each.',
      },
      {
        title: 'Build',
        text: 'You choose, and we set it up or build the part that is missing.',
      },
      {
        title: 'Support',
        text: 'We show your team how to use it and check that it solves the first problem.',
      },
    ],
    questions: [
      {
        question: 'Do we need technical knowledge?',
        answer: 'No. Explain the problem in your own words and we handle the technical side.',
      },
      {
        question: 'What if we do not need anything new?',
        answer:
          'Then we will say so. Sometimes using an existing tool properly is the best solution.',
      },
      {
        question: 'Can you work with systems we already have?',
        answer:
          'In many cases, yes. We first check what they allow, then tell you what can be kept, connected or replaced.',
      },
      {
        question: 'Do you work outside Jaffna?',
        answer:
          'Yes. We are based in Jaffna and work with businesses across Sri Lanka. Calls, plans and progress can be shared online.',
      },
    ],
  },
};

export const servicePages: readonly ServicePage[] = services.map((service) => ({
  ...content[service.slug],
  service,
  path: `/services/${service.slug}`,
}));

export function getServicePage(slug: string): ServicePage | undefined {
  return servicePages.find((page) => page.service.slug === slug);
}
