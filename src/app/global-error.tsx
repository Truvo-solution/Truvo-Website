'use client';
import { useEffect } from 'react';
import { reportClientFailure } from '@/shared/lib/monitoring/browser.client';
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientFailure('app.global-render', error);
  }, [error]);
  return (
    <html lang="en">
      <body>
        <main>
          <h1>The website could not load</h1>
          <p>Please try again in a moment.</p>
          <button type="button" onClick={reset}>
            Try again
          </button>
          <p>
            <a href="/">Return to the website</a>
          </p>
        </main>
      </body>
    </html>
  );
}
