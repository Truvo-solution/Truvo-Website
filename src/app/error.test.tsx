import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import ErrorPage from './error';
const report = vi.hoisted(() => vi.fn());
vi.mock('@/shared/lib/monitoring/browser.client', () => ({
  reportClientFailure: report,
}));
it('reports the render failure, hides private messages and offers a reset', () => {
  const error = new Error('private@example.com');
  const reset = vi.fn();
  render(<ErrorPage error={error} reset={reset} />);
  expect(report).toHaveBeenCalledWith('app.render', error);
  expect(screen.queryByText(/private@example/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(reset).toHaveBeenCalledOnce();
});
