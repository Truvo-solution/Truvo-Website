import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FAQSection } from '@/features/faq';
import { faqDeckCards, faqItems } from '@/features/faq/domain/faqs';

describe('TRUVO FAQSection', () => {
  it('renders the TRUVO heading, all 4 fanned deck images, all 10 FAQs, and zero PLNTY copy', () => {
    render(<FAQSection />);

    expect(screen.getByText('FREQUENTLY ASKED QUESTIONS')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: /Everything you need to know before we build something great\./i,
      }),
    ).toBeInTheDocument();

    for (const card of faqDeckCards) {
      const img = screen.getByAltText(card.alt);
      expect(img).toBeInTheDocument();
      expect(img.getAttribute('src')).toContain(card.src.split('/').pop()!);
    }

    for (const item of faqItems) {
      expect(screen.getByRole('button', { name: item.question })).toBeInTheDocument();
    }

    expect(screen.queryByText(/Plnty/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/school/i)).not.toBeInTheDocument();
  });

  it('starts with FAQ 01 expanded and toggles accordion items with ARIA attributes', () => {
    render(<FAQSection />);

    const firstTrigger = screen.getByRole('button', { name: faqItems[0].question });
    const secondTrigger = screen.getByRole('button', { name: faqItems[1].question });

    expect(firstTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(secondTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText(faqItems[0].answer)).toBeInTheDocument();

    // Open FAQ 02 (collapses FAQ 01)
    fireEvent.click(secondTrigger);
    expect(secondTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(firstTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText(faqItems[1].answer)).toBeInTheDocument();

    // Clicking an expanded FAQ collapses it
    fireEvent.click(secondTrigger);
    expect(secondTrigger).toHaveAttribute('aria-expanded', 'false');
  });
});
