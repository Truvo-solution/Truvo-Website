import { describe, expect, it } from 'vitest';
import { faqItems } from './faqs';
import { resolveFaqs } from './resolveFaqs';

describe('resolveFaqs', () => {
  it.each([null, undefined, [], [{ _id: 'a', question: ' ', answer: 'Yes.' }]])(
    'keeps the built-in questions when nothing usable is published',
    (rows) => {
      expect(resolveFaqs(rows)).toBe(faqItems);
    },
  );

  it('shows published questions in order and skips incomplete ones', () => {
    const rows = [
      { _id: 'b', question: 'First?', answer: ' One. ' },
      { _id: 'c', question: 'No answer yet?' },
      { _id: 'a', question: 'Second?', answer: 'Two.' },
    ];
    expect(resolveFaqs(rows)).toEqual([
      { id: 'faq-b', question: 'First?', answer: 'One.' },
      { id: 'faq-a', question: 'Second?', answer: 'Two.' },
    ]);
  });
});
