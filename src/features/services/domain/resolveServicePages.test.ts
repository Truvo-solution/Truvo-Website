import { describe, expect, it } from 'vitest';
import { resolveServicePages } from './resolveServicePages';
import { servicePages } from './servicePages';

describe('resolveServicePages', () => {
  it('keeps the built-in pages when Sanity is unavailable or empty', () => {
    expect(resolveServicePages(null)).toEqual(servicePages);
    expect(resolveServicePages([])).toEqual(servicePages);
  });

  it('replaces only the published fields of the matching page', () => {
    const pages = resolveServicePages([
      { slug: 'website-development', title: 'Websites', heading: null, tags: [], intro: 'New.' },
    ]);
    const before = servicePages[3];
    expect(pages[3]).toEqual({
      ...before,
      intro: 'New.',
      service: { ...before.service, title: 'Websites' },
    });
    expect(pages.filter((_, index) => index !== 3)).toEqual(
      servicePages.filter((_, index) => index !== 3),
    );
  });

  it('ignores a broken list and unknown pages, and never adds an address', () => {
    const pages = resolveServicePages([
      { slug: 'it-solutions', steps: [{ title: 'Only a title' }] },
      { slug: 'marketing', title: 'Marketing' },
    ]);
    expect(pages).toEqual(servicePages);
  });
});
