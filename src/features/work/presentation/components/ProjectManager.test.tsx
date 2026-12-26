import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProjectManager } from './ProjectManager';
import { publishedProjects } from '../../../../../tests/fixtures/projects';
const providers = vi.hoisted(() => ({
  list: vi.fn(),
  save: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  remove: vi.fn(),
  authorize: vi.fn(),
}));
vi.mock('@/features/work/infrastructure/contentAccess.client', () => ({
  verifyContentAdministrator: providers.authorize,
}));
vi.mock('firebase/auth', () => ({
  getAuth: () => ({}),
  inMemoryPersistence: {},
  setPersistence: vi.fn(),
  signInWithEmailAndPassword: providers.signIn,
  signOut: providers.signOut,
}));
vi.mock('@/shared/lib/firebase/browser.client', () => ({ getFirebaseBrowserApp: () => ({}) }));
vi.mock('@/features/work/infrastructure/firebaseProjects.client', () => ({
  createProjectEditorGateway: () => ({
    list: providers.list,
    save: providers.save,
    remove: providers.remove,
  }),
  ProjectEditError: class extends Error {},
}));
vi.mock('./ProjectSectionControl', () => ({ ProjectSectionControl: () => null }));
afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  providers.signIn.mockResolvedValue({ user: { getIdToken: async () => 'test-only-token' } });
  providers.authorize.mockResolvedValue(undefined);
  providers.signOut.mockResolvedValue(undefined);
  providers.list.mockResolvedValue([]);
});
async function login() {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'maintainer@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-only-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}
describe('project maintainer editor', () => {
  it('does not expose the editor to a signed-in account without maintainer access', async () => {
    providers.list.mockRejectedValue(new Error('permission denied'));
    render(<ProjectManager />);
    await login();
    await screen.findByRole('alert');
    expect(screen.queryByRole('button', { name: 'New project' })).toBeNull();
    expect(providers.signOut).toHaveBeenCalled();
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });
  it('blocks invalid publication and retains all fields and the stable ID after a failed save', async () => {
    providers.save
      .mockRejectedValueOnce(new Error('offline'))
      .mockImplementationOnce(async (project) => ({ ...project, revision: 1 }));
    render(<ProjectManager />);
    await login();
    fireEvent.click(await screen.findByRole('button', { name: 'New project' }));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'New client work' } });
    fireEvent.change(screen.getByLabelText('URL slug'), { target: { value: 'new-client-work' } });
    fireEvent.change(screen.getByLabelText('Website URL'), {
      target: { value: 'https://tastyigniter.com/demo' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Publish project' }));
    await screen.findByRole('alert');
    expect(providers.save).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Description'), {
      target: { value: 'Approved public description.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add image' }));
    fireEvent.change(screen.getByLabelText('Image URL 1'), { target: { value: '/favicon.svg' } });
    fireEvent.change(screen.getByLabelText('Alternative text 1'), {
      target: { value: 'Client identity' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Publish project' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Your input is retained'),
    );
    expect(screen.getByLabelText('Title')).toHaveValue('New client work');
    expect(screen.getByLabelText('Description')).toHaveValue('Approved public description.');
    expect(screen.getByLabelText('Alternative text 1')).toHaveValue('Client identity');
    expect(screen.queryByRole('status')).toBeNull();
    expect(providers.save.mock.calls[0][0].websiteUrl).toBe('https://tastyigniter.com/demo');
    expect(providers.save.mock.calls[0][0].slug).toBe('new-client-work');
    expect(screen.queryByRole('link', { name: 'View published project' })).toBeNull();
    const stableId = providers.save.mock.calls[0][0].id;
    fireEvent.click(screen.getByRole('button', { name: 'Publish project' }));
    await screen.findByRole('status');
    expect(providers.save.mock.calls[1][0].id).toBe(stableId);
    expect(screen.getByRole('status')).toHaveTextContent('Published.');
    expect(screen.getByRole('link', { name: 'View published project' })).toHaveAttribute(
      'href',
      '/projects/new-client-work',
    );
    expect(screen.getByRole('link', { name: 'View website' })).toHaveAttribute('href', '/');
  });
});

it('requires explicit slug confirmation and retains archived content on deletion failure', async () => {
  const archived = { ...publishedProjects[0], status: 'archived' };
  providers.list.mockResolvedValue([archived]);
  providers.remove.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
  render(<ProjectManager />);
  await login();
  fireEvent.click(await screen.findByRole('button', { name: `${archived.title} — archived` }));
  const button = screen.getByRole('button', { name: 'Permanently delete project' });
  expect(button).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Publish project' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Type the project slug to delete'), {
    target: { value: 'wrong' },
  });
  expect(button).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Type the project slug to delete'), {
    target: { value: archived.slug },
  });
  fireEvent.click(button);
  await screen.findByRole('alert');
  expect(screen.getByLabelText('Title')).toHaveValue(archived.title);
  expect(screen.getByLabelText('Type the project slug to delete')).toHaveValue(archived.slug);
  expect(screen.queryByRole('status')).toBeNull();
  fireEvent.click(button);
  await screen.findByRole('status');
  expect(screen.queryByLabelText('Title')).toBeNull();
  expect(screen.getByRole('status')).toHaveTextContent('permanently deleted');
});

it('does not open project management when the independent server check rejects the signed-in user', async () => {
  providers.authorize.mockRejectedValue(new Error('forbidden'));
  render(<ProjectManager />);
  await login();
  await screen.findByRole('alert');
  expect(providers.list).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'New project' })).toBeNull();
  expect(providers.signOut).toHaveBeenCalled();
});
