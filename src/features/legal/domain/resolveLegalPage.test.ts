import { describe, expect, it } from 'vitest';
import { legalPages } from './legalPages';
import { toLegalBlocks } from './legalText';
import { resolveLegalPage } from './resolveLegalPage';

const row = {
  page: 'privacy-policy',
  title: 'Privacy',
  updatedAt: '2027-02-01',
  intro: 'New introduction',
  metaDescription: 'New description',
  body: toLegalBlocks('## Heading\nText'),
};

describe('legal pages', () => {
  it('turns plain lines into headings, bullets and links', () => {
    const [heading, bullet] = toLegalBlocks('## Title\n\n- See [our page](/a) now');
    expect(heading).toMatchObject({ style: 'h2', children: [{ text: 'Title' }] });
    expect(bullet).toMatchObject({ listItem: 'bullet', markDefs: [{ href: '/a' }] });
    expect(bullet!.children.map(({ text }) => text)).toEqual(['See ', 'our page', ' now']);
    expect(bullet!.children[1]!.marks).toEqual([bullet!.markDefs[0]!._key]);
  });

  it('shows the published text of the matching page', () => {
    expect(resolveLegalPage('privacy-policy', [row])).toMatchObject({
      path: '/privacy-policy',
      title: 'Privacy',
      updatedAt: '2027-02-01',
    });
    expect(resolveLegalPage('terms-and-conditions', [row]).title).toBe('Terms and Conditions');
  });

  it('keeps the complete built-in page when Sanity is unavailable or the text is incomplete', () => {
    expect(resolveLegalPage('privacy-policy', null)).toBe(legalPages[0]);
    expect(resolveLegalPage('privacy-policy', [{ ...row, body: [] }])).toBe(legalPages[0]);
  });
});
