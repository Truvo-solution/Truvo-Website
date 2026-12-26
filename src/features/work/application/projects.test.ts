import { describe, expect, it, vi } from 'vitest';
import { deleteProject } from './projects';
import { publishedProjects } from '../../../../tests/fixtures/projects';
function gateway() {
  return { list: vi.fn(), save: vi.fn(), remove: vi.fn().mockResolvedValue(undefined) };
}
describe('confirmed project deletion', () => {
  it('requires persisted archive state and an exact slug confirmation before contacting the provider', async () => {
    const provider = gateway();
    const project = publishedProjects[0];
    await expect(deleteProject(project, project.slug, provider)).rejects.toThrow('Archive');
    await expect(
      deleteProject({ ...project, status: 'archived', revision: 0 }, project.slug, provider),
    ).rejects.toThrow('Archive');
    await expect(
      deleteProject({ ...project, status: 'archived' }, 'wrong-slug', provider),
    ).rejects.toThrow('exact');
    expect(provider.remove).not.toHaveBeenCalled();
    const archived = { ...project, status: 'archived' as const };
    await deleteProject(archived, archived.slug, provider);
    expect(provider.remove).toHaveBeenCalledWith(archived);
  });
  it('does not claim completion after a rejected deletion', async () => {
    const provider = gateway();
    provider.remove.mockRejectedValue(new Error('offline'));
    const archived = { ...publishedProjects[0], status: 'archived' as const };
    await expect(deleteProject(archived, archived.slug, provider)).rejects.toThrow('offline');
  });
});
