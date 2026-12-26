import { describe, expect, it, vi } from 'vitest';
import { loadHomepageProjectSection } from './projectSection';
import { publishedProjects, draftProject } from '../../../../tests/fixtures/projects';
const published = {
  listPublished: async () =>
    publishedProjects.map((project) => ({ id: project.id, data: project })),
};
describe('homepage project section policy', () => {
  it('shows only enabled sections with valid published content', async () => {
    const result = await loadHomepageProjectSection(
      { read: async () => ({ enabled: true, revision: 1 }) },
      published,
    );
    expect(result.visible).toBe(true);
    expect(result.projects).toHaveLength(3);
    expect(result.projects[0]).not.toHaveProperty('status');
  });
  it.each([
    { enabled: false, revision: 1 },
    { enabled: false, revision: 0 },
    { enabled: true, revision: 0 },
  ])('does not fetch content for disabled or unsaved settings: %j', async (setting) => {
    const listPublished = vi.fn();
    expect(
      (await loadHomepageProjectSection({ read: async () => setting }, { listPublished })).visible,
    ).toBe(false);
    expect(listPublished).not.toHaveBeenCalled();
  });
  it('hides an empty, draft-only or invalid published catalogue', async () => {
    for (const data of [
      [],
      [{ id: draftProject.id, data: draftProject }],
      [{ id: publishedProjects[0].id, data: { ...publishedProjects[0], images: [] } }],
    ]) {
      expect(
        await loadHomepageProjectSection(
          { read: async () => ({ enabled: true, revision: 1 }) },
          { listPublished: async () => data },
        ),
      ).toEqual({ visible: false, projects: [], status: 'empty' });
    }
  });
  it('hides rather than using stale or default-visible content when either source fails', async () => {
    expect(
      (
        await loadHomepageProjectSection(
          {
            read: async () => {
              throw new Error('private');
            },
          },
          published,
        )
      ).status,
    ).toBe('unavailable');
    expect(
      await loadHomepageProjectSection(
        { read: async () => ({ enabled: true, revision: 1 }) },
        {
          listPublished: async () => {
            throw new Error('private');
          },
        },
      ),
    ).toEqual({ visible: false, projects: [], status: 'unavailable' });
    expect(
      (
        await loadHomepageProjectSection(
          { read: async () => ({ enabled: 'true', revision: 1 }) as never },
          published,
        )
      ).visible,
    ).toBe(false);
  });
});
