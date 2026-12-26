import { describe, expect, it, vi } from 'vitest';
import { projectSchema, selectPublishedProjects } from './project';
import { loadPublishedProjects, saveProject } from '../application/projects';
import { draftProject, publishedProjects } from '../../../../tests/fixtures/projects';
const entries = (projects = publishedProjects) =>
  projects.map((project) => ({ id: project.id, data: project }));
describe('project publication boundary', () => {
  it('excludes drafts, invalid content, unpersisted records and mismatched identifiers', () => {
    const records = entries([
      publishedProjects[0],
      draftProject,
      { ...publishedProjects[1], images: [] },
      { ...publishedProjects[2], revision: 0 },
    ]);
    records.push({ id: 'wrong-path', data: publishedProjects[1] });
    expect(selectPublishedProjects(records).map((project) => project.id)).toEqual([
      publishedProjects[0].id,
    ]);
  });
  it('excludes every conflicting slug instead of choosing an arbitrary public project', () => {
    expect(
      selectPublishedProjects(
        entries([
          publishedProjects[0],
          { ...publishedProjects[1], slug: publishedProjects[0].slug },
        ]),
      ),
    ).toEqual([]);
  });
  it('orders by explicit display order with stable identifier tie breaking', () => {
    expect(
      selectPublishedProjects(
        entries(
          [...publishedProjects].reverse().map((project) => ({ ...project, displayOrder: 2 })),
        ),
      ).map((project) => project.id),
    ).toEqual(publishedProjects.map((project) => project.id));
  });
  it.each([
    { images: [{ url: 'javascript:alert(1)', alt: 'Visual' }] },
    { images: [{ url: 'https://user:password@example.com/image.png', alt: 'Visual' }] },
    { images: [{ url: '/../private.png', alt: 'Visual' }] },
    { images: [{ url: '/favicon.svg', alt: '   ' }] },
    { slug: '../secret' },
    { displayOrder: 1.5 },
    { title: '   ' },
    { description: '' },
  ])('rejects invalid publication: %j', (patch) => {
    expect(projectSchema.safeParse({ ...publishedProjects[0], ...patch }).success).toBe(false);
  });
  it('permits incomplete drafts but validates their identity and title', () => {
    expect(projectSchema.safeParse({ ...draftProject, description: '' }).success).toBe(true);
    expect(projectSchema.safeParse({ ...draftProject, title: '' }).success).toBe(false);
  });
  it('distinguishes a genuinely empty catalogue from a failed backend without leaking errors', async () => {
    expect(await loadPublishedProjects({ listPublished: async () => [] })).toEqual({
      status: 'ready',
      projects: [],
    });
    expect(
      await loadPublishedProjects({
        listPublished: async () => {
          throw new Error('private diagnostics');
        },
      }),
    ).toEqual({ status: 'unavailable', projects: [] });
  });
  it('passes only published public fields to presentation', async () => {
    const result = await loadPublishedProjects({
      listPublished: async () => entries([publishedProjects[0], draftProject]),
    });
    expect(result.projects).toHaveLength(1);
    expect(result.projects[0]).not.toHaveProperty('revision');
    expect(result.projects[0]).not.toHaveProperty('status');
  });
  it('rejects invalid publication before calling its provider', async () => {
    const save = vi.fn();
    await expect(
      saveProject(
        { ...draftProject, status: 'published' },
        { save, list: async () => [], remove: async () => {} },
      ),
    ).rejects.toThrow();
    expect(save).not.toHaveBeenCalled();
  });
});

it('keeps lowercase slugs independent from optional HTTPS website URLs', () => {
  expect(
    projectSchema.safeParse({
      ...publishedProjects[0],
      slug: 'tastyigniter-demo',
      websiteUrl: 'https://tastyigniter.com/demo',
    }).success,
  ).toBe(true);
  expect(projectSchema.safeParse({ ...publishedProjects[0], websiteUrl: '' }).success).toBe(true);
  expect(
    projectSchema.safeParse({ ...publishedProjects[0], slug: 'https://tastyigniter.com/demo' })
      .success,
  ).toBe(false);
  for (const websiteUrl of [
    'javascript:alert(1)',
    'http://example.com',
    'https://user:password@example.com',
    'https://example.com/with spaces',
  ]) {
    expect(projectSchema.safeParse({ ...publishedProjects[0], websiteUrl }).success).toBe(false);
  }
});

it('hides archived projects while retaining their complete content for restoration', () => {
  const archived = { ...publishedProjects[0], status: 'archived' as const };
  expect(projectSchema.parse(archived)).toEqual(archived);
  expect(selectPublishedProjects([{ id: archived.id, data: archived }])).toEqual([]);
});
