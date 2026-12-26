'use client';
import { useEffect } from 'react';
import { reportClientFailure } from '@/shared/lib/monitoring/browser.client';
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientFailure('app.render', error);
  }, [error]);
  return (
    <main id="main" className="section-pad container">
      <h1>Something went wrong</h1>
      <p>Please try again. Your request may not have completed.</p>
      <button type="button" onClick={reset}>
        Try again
      </button>
      <p>
        <a href="/">Return to the website</a>
      </p>
    </main>
  );
}
