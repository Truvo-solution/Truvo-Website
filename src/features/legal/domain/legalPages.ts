import { toLegalBlocks, type LegalBlock } from './legalText';

export type LegalSlug = 'privacy-policy' | 'terms-and-conditions';

export interface LegalPage {
  slug: LegalSlug;
  path: `/${LegalSlug}`;
  title: string;
  updatedAt: string;
  intro: string;
  metaDescription: string;
  body: LegalBlock[];
}

const privacyPolicy = `
## 1. Who we are
Truvo Solutions ("Truvo", "we") is an IT company in Jaffna, Sri Lanka. We decide how the personal data described here is used, which makes us the controller under Sri Lankan data protection law.
For any question about your data, email [hello@truvosolutions.com](mailto:hello@truvosolutions.com).

## 2. The law this policy follows
This policy is written to follow the Personal Data Protection Act, No. 9 of 2022, as amended by the Personal Data Protection (Amendment) Act, No. 22 of 2025. The main duties for organisations that handle personal data apply from 1 January 2027. The date for the part of the Act on individual rights is set separately by the Government. We already accept the requests listed in section 8.

## 3. What we collect
When you book a call or send a project enquiry, we collect:
- Your name and email address
- Your contact number, company name and website address, if you give them
- The service you are interested in and your estimated budget, if you give it
- What you write about your project
- The date and time of your meeting, and your time zone
If you email us, we also receive your message and email address. Our website does not ask for card details, passwords or identity numbers. Please do not send them to us through the form.

## 4. Why we use it, and our legal basis
- To answer your enquiry, arrange the meeting and prepare a proposal: these are steps taken at your request before a contract.
- To deliver and support a project you have agreed with us: this is needed for the contract.
- To keep accounts and other records the law requires: this is a legal duty.
- To keep the website secure and working: this is our legitimate interest in running a safe service.
We do not sell your data. We do not use it for marketing messages unless you agree first, and you can withdraw that agreement at any time.

## 5. Do you have to give us this data?
No law requires you to. We need your name, email address, chosen service and project details to arrange a meeting. Without them we cannot confirm a booking. The other fields are optional.

## 6. Who receives it
We share data only with the services that make the website and meetings work:
- Cal.com handles bookings. It receives your booking and enquiry details and sends the confirmation.
- Google Meet hosts the video call.
- Cloudflare hosts and protects the website. It processes technical data such as your IP address.
- Gravatar may show your public profile picture during booking. It receives a coded version (hash) of your email address and your IP address, not the email address itself.
- Sanity stores the website's text and images. Your browser may load images from its servers.
We may also share data when a law or court order requires it.
These companies may process data outside Sri Lanka. By asking for a meeting, you ask us to take steps that need this transfer.

## 7. How long we keep it
We keep enquiries and booking details for up to 2 years after our last contact with you, then delete them. If you become a client, we keep project and accounting records for as long as the contract and the law require.

## 8. Your rights
The Act gives you the right to:
- Ask for access to your personal data (section 13)
- Withdraw consent, or object to certain uses (section 14)
- Have wrong or incomplete data corrected (section 15)
- Have data erased in the cases the Act lists (section 16)
- Ask for a review of a decision made only by automated processing (section 18). We do not make such decisions.
Email your request to [hello@truvosolutions.com](mailto:hello@truvosolutions.com). We may need to confirm your identity. We will answer in writing within one month. If we need more time, we will tell you within that month, and the total will not be more than three months. There is no charge.
If you are not satisfied, you can complain to the [Data Protection Authority of Sri Lanka](https://dpa.gov.lk). If we refuse a request, the Act also gives you a right of appeal to the Authority.

## 9. Cookies and browser storage
We do not use advertising or analytics cookies. The website keeps small notes in your browser's session storage, for example that you closed a greeting. Your browser removes them when you close the tab. Cloudflare may set a cookie that is needed for security.

## 10. How we protect it
The website uses an encrypted connection (HTTPS), and only the people who need your details to answer you can see them. No online service is completely free of risk. If a data breach affects you, we will act as the Act requires.

## 11. Children
Our services are for businesses. We do not knowingly collect data from children. If you think a child has sent us data, tell us and we will delete it.

## 12. Changes to this policy
When we change this policy, we publish the new text here and update the date at the top.
`;

const terms = `
## 1. About these terms
These terms apply when you use truvosolutions.com, the website of Truvo Solutions ("Truvo", "we"), an IT company in Jaffna, Sri Lanka. If you do not agree with them, please do not use the website.

## 2. Information on this website
We describe our services in general terms and work to keep the information correct. It is not a quotation, a promise of a result or professional advice for your situation. Blog articles are for general information.

## 3. Bookings and enquiries
- Booking a call or sending an enquiry is free and does not create a project contract.
- Please give correct details and book only for yourself or a business you may speak for.
- We may move or cancel a meeting, and we will tell you if we do. If you cannot attend, please cancel or choose another time.

## 4. Project work
Every project has its own written quotation or agreement. It sets the scope, price, payment, timeline, ownership of the finished work and support. If it differs from these terms, the project agreement applies.
Quotations, agreements and approvals can be made electronically. The Electronic Transactions Act, No. 19 of 2006, as amended by Act No. 25 of 2017, recognises electronic records and contracts.

## 5. Ownership of website content
The Truvo name, logo, text, graphics and design on this website belong to Truvo or are used with permission. They are protected by law, including the Intellectual Property Act, No. 36 of 2003. You may view, share links to and print pages for your own use. Ask us in writing before you copy or reuse them for business.

## 6. Acceptable use
You must not:
- Try to enter our systems or data without permission
- Send harmful code, spam or false bookings, or overload the website
- Use the website to break the law or harm other people
Unauthorised access and similar acts can be offences under the Computer Crime Act, No. 24 of 2007.

## 7. Other websites and services
Our website links to or uses services run by others, such as Cal.com and Google Meet. Their own terms and privacy policies apply when you use them.

## 8. Our responsibility
We work to keep the website available and safe, but we cannot promise that it will always be free of errors or interruptions. As far as the law allows, we are not responsible for loss caused by relying on general information on this website or by the website being unavailable.
Nothing in these terms removes a right or a responsibility that the law does not allow to be removed, including under the Unfair Contract Terms Act, No. 26 of 1997, and the Consumer Affairs Authority Act, No. 9 of 2003.

## 9. Privacy
Our [Privacy Policy](/privacy-policy) explains how we use personal data.

## 10. Governing law
These terms follow the laws of Sri Lanka, and the courts of Sri Lanka handle any dispute. Please contact us first, so we can try to solve the problem together.

## 11. Changes
We may update these terms. The new text applies from the date shown at the top of this page.

## 12. Contact
Email [hello@truvosolutions.com](mailto:hello@truvosolutions.com).
`;

export const legalPages: readonly LegalPage[] = [
  {
    slug: 'privacy-policy',
    path: '/privacy-policy',
    title: 'Privacy Policy',
    updatedAt: '2026-12-28',
    intro:
      'This page explains what personal data we collect when you use our website, why we need it, who receives it and what you can ask us to do with it.',
    metaDescription:
      'How Truvo Solutions in Jaffna, Sri Lanka collects, uses, shares and protects your personal data, and how to use your rights.',
    body: toLegalBlocks(privacyPolicy),
  },
  {
    slug: 'terms-and-conditions',
    path: '/terms-and-conditions',
    title: 'Terms and Conditions',
    updatedAt: '2026-12-28',
    intro:
      'These are the rules for using our website and booking a call with us. Each project has its own written agreement.',
    metaDescription:
      'The terms for using the Truvo Solutions website: bookings, project agreements, content ownership, acceptable use and governing law.',
    body: toLegalBlocks(terms),
  },
];
