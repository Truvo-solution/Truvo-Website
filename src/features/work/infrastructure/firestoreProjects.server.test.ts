import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFirestoreProjectGateway } from './firestoreProjects.server';
import { loadPublishedProjects } from '../application/projects';
import { draftProject, publishedProjects } from '../../../../tests/fixtures/projects';
vi.mock('server-only', () => ({}));
vi.mock('@/shared/config/firebase.server', () => ({
  getFirebaseServerConfig: () => ({ projectId: 'demo-truvo-projects' }),
}));
function value(input: unknown): unknown {
  if (typeof input === 'string') return { stringValue: input };
  if (typeof input === 'number') return { integerValue: String(input) };
  if (Array.isArray(input)) return { arrayValue: { values: input.map(value) } };
  return { mapValue: { fields: fields(input as Record<string, unknown>) } };
}
function fields(input: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(input).map(([key, entry]) => [key, value(entry)]));
}
const row = (project = publishedProjects[0]) => ({
  document: {
    name: `projects/demo-truvo-projects/databases/(default)/documents/projects/${project.id}`,
    fields: fields(project),
  },
});
afterEach(() => {
  vi.unstubAllGlobals();
});
describe('published Firestore server transport', () => {
  it('rechecks published status on every request instead of serving an archived project from a warm cache', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json([
          row(),
          row(draftProject),
          row({ ...publishedProjects[1], status: 'archived' }),
        ]),
      )
      .mockResolvedValueOnce(Response.json([]));
    const match = vi
      .fn()
      .mockResolvedValue(
        Response.json([{ id: publishedProjects[0].id, data: publishedProjects[0] }]),
      );
    const put = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    vi.stubGlobal('caches', { default: { match, put } });
    const gateway = createFirestoreProjectGateway();
    expect((await gateway.listPublished()).map((project) => project.id)).toEqual([
      publishedProjects[0].id,
    ]);
    expect(await gateway.listPublished()).toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(match).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
    const request = fetcher.mock.calls[0][1];
    expect(request.cache).toBe('no-store');
    expect(request.headers).not.toHaveProperty('Authorization');
    expect(JSON.parse(request.body).structuredQuery).toMatchObject({
      limit: 100,
      where: {
        fieldFilter: {
          field: { fieldPath: 'status' },
          op: 'EQUAL',
          value: { stringValue: 'published' },
        },
      },
    });
  });
  it('does not serve old content or expose upstream errors after a failed fresh read', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('sensitive upstream detail', { status: 403 })),
    );
    vi.stubGlobal('caches', {
      default: {
        match: async () =>
          Response.json([{ id: publishedProjects[0].id, data: publishedProjects[0] }]),
      },
    });
    expect(await loadPublishedProjects(createFirestoreProjectGateway())).toEqual({
      status: 'unavailable',
      projects: [],
    });
  });
  it('rejects responses exceeding the streamed byte limit', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('x'.repeat(1500001))));
    await expect(createFirestoreProjectGateway().listPublished()).rejects.toThrow('content limit');
  });
  it('rejects documents from another project or a nested path', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          Response.json([
            { document: { ...row().document, name: row().document.name + '/private/nested' } },
          ]),
        ),
    );
    await expect(createFirestoreProjectGateway().listPublished()).rejects.toThrow(
      'Invalid project document',
    );
  });
});

it('continues with an exclusive document cursor instead of dropping projects beyond the first page', async () => {
  const projects = Array.from({ length: 101 }, (_, index) => ({
    ...publishedProjects[0],
    id: `${index.toString(16).padStart(8, '0')}-1111-4111-8111-111111111111`,
    slug: `project-${index}`,
    displayOrder: index,
  }));
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json(projects.slice(0, 100).map(row)))
    .mockResolvedValueOnce(Response.json(projects.slice(100).map(row)));
  vi.stubGlobal('fetch', fetcher);
  const result = await createFirestoreProjectGateway().listPublished();
  expect(result).toHaveLength(101);
  expect(JSON.parse(fetcher.mock.calls[1][1].body).structuredQuery.startAt).toEqual({
    before: false,
    values: [{ referenceValue: row(projects[99]).document.name }],
  });
});

it('decodes boolean section settings and reads them without cross-request caching', async () => {
  const fetcher = vi.fn().mockResolvedValue(
    Response.json({
      fields: { enabled: { booleanValue: true }, revision: { integerValue: '2' } },
    }),
  );
  vi.stubGlobal('fetch', fetcher);
  const { createProjectSectionSettingsReader } = await import('./firestoreProjects.server');
  expect(await createProjectSectionSettingsReader().read()).toEqual({ enabled: true, revision: 2 });
  expect(fetcher.mock.calls[0][0]).toContain('/documents/siteSettings/projects');
  expect(fetcher.mock.calls[0][1].cache).toBe('no-store');
});
it('treats missing section settings as disabled and rejects malformed settings', async () => {
  const { createProjectSectionSettingsReader } = await import('./firestoreProjects.server');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));
  expect(await createProjectSectionSettingsReader().read()).toEqual({
    enabled: false,
    revision: 0,
  });
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      Response.json({
        fields: { enabled: { stringValue: 'true' }, revision: { integerValue: '1' } },
      }),
    ),
  );
  await expect(createProjectSectionSettingsReader().read()).rejects.toThrow();
});

it('reads URL-based images as references without fetching remote image bytes on the server', async () => {
  const project = {
    ...publishedProjects[0],
    images: [{ url: 'https://images.example.com/client.jpg', alt: 'Public client screenshot' }],
  };
  const fetcher = vi.fn().mockResolvedValue(Response.json([row(project)]));
  vi.stubGlobal('fetch', fetcher);
  expect(await createFirestoreProjectGateway().listPublished()).toHaveLength(1);
  expect(fetcher).toHaveBeenCalledOnce();
  expect(String(fetcher.mock.calls[0][0])).toContain('https://firestore.googleapis.com/');
});
