'use client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProjectSectionControl } from './ProjectSectionControl';
const gateway = vi.hoisted(() => ({ read: vi.fn(), save: vi.fn() }));
vi.mock('../../infrastructure/firebaseProjectSection.client', () => ({
  createProjectSectionSettingsGateway: () => gateway,
}));
vi.mock('../../infrastructure/firebaseProjects.client', () => ({
  ProjectEditError: class extends Error {},
}));
afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  gateway.read.mockResolvedValue({ enabled: false, revision: 0 });
});
it('saves section visibility only on an explicit maintainer action and confirms accepted values', async () => {
  gateway.save.mockResolvedValue({ enabled: true, revision: 1 });
  render(<ProjectSectionControl />);
  const button = screen.getByRole('button', { name: 'Show project section' });
  await waitFor(() => expect(button).toBeEnabled());
  expect(gateway.save).not.toHaveBeenCalled();
  fireEvent.click(button);
  await screen.findByRole('status');
  expect(gateway.save).toHaveBeenCalledWith({ enabled: true, revision: 0 });
  expect(screen.getByRole('button', { name: 'Hide project section' })).toBeEnabled();
});
it('retains the accepted setting after a save failure and permits retry', async () => {
  gateway.read.mockResolvedValue({ enabled: true, revision: 3 });
  gateway.save
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ enabled: false, revision: 4 });
  render(<ProjectSectionControl />);
  const button = await screen.findByRole('button', { name: 'Hide project section' });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
  await screen.findByRole('alert');
  expect(button).toBeEnabled();
  expect(screen.queryByRole('status')).toBeNull();
  fireEvent.click(button);
  expect(await screen.findByRole('status')).toHaveTextContent('disabled');
  expect(screen.getByRole('button', { name: 'Show project section' })).toBeEnabled();
});
it('does not allow a blind write after a read failure and can reload the setting', async () => {
  gateway.read
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ enabled: false, revision: 0 });
  render(<ProjectSectionControl />);
  await screen.findByRole('alert');
  expect(screen.getByRole('button', { name: 'Show project section' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Reload section setting' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Show project section' })).toBeEnabled(),
  );
});
