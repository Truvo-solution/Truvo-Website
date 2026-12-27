'use client';

import { ArrowDown } from 'lucide-react';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { scrollToSectionHash, triggerOpenBookingFlow } from '@/shared/lib/browser/navigation';

export function HeroActions() {
  return (
    <>
      <BookACallLink
        defaultLabel="BOOK A CALL"
        href="#contact"
        onNavigateHash={() => triggerOpenBookingFlow()}
      />
      <a
        className="text-link text-link--light"
        href="#services"
        onClick={(event) => {
          event.preventDefault();
          scrollToSectionHash('#services');
        }}
      >
        View services <ArrowDown size={15} aria-hidden="true" />
      </a>
    </>
  );
}
