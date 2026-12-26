import fs from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { createProjectEditorGateway } from '@/features/work/infrastructure/firebaseProjects.client';
import { draftProject, publishedProjects } from '../fixtures/projects';

vi.mock('server-only', () => ({}));
let environment: RulesTestEnvironment;
beforeAll(async () => {
  environment = await initializeTestEnvironment({
    projectId: 'demo-truvo-projects',
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules: fs.readFileSync('firebase/firestore.rules', 'utf8'),
    },
  });
});
afterAll(async () => {
  await environment?.cleanup();
});
beforeEach(async () => {
  await environment.clearFirestore();
  await environment.withSecurityRulesDisabled(async (context) => {
    const database = context.firestore();
    await setDoc(doc(database, 'projectMaintainers', 'maintainer'), { active: true });
  });
});
function db(user?: string) {
  return (user
    ? environment.authenticatedContext(user)
    : environment.unauthenticatedContext()
  ).firestore() as unknown as Firestore;
}
function editor(user = 'maintainer') {
  return createProjectEditorGateway(db(user));
}

describe('Firestore project publication rules and editor transactions', () => {
  it('denies unauthenticated and non-maintainer writes and role escalation', async () => {
    const project = publishedProjects[0];
    await assertFails(setDoc(doc(db(), 'projects', project.id), project));
    await assertFails(setDoc(doc(db('outsider'), 'projects', project.id), project));
    await assertFails(
      setDoc(doc(db('outsider'), 'projectMaintainers', 'outsider'), { active: true }),
    );
  });
  it('allows an authorized maintainer to create, publish, edit and unpublish a stable project', async () => {
    const gateway = editor();
    const created = await gateway.save({ ...draftProject, revision: 0 });
    expect(created.revision).toBe(1);
    await assertFails(getDoc(doc(db(), 'projects', created.id)));
    const published = await gateway.save({
      ...created,
      description: 'Approved project description.',
      images: publishedProjects[0].images,
      status: 'published',
    });
    const visible = await assertSucceeds(getDoc(doc(db(), 'projects', published.id)));
    expect(visible.data()?.title).toBe(published.title);
    const edited = await gateway.save({ ...published, title: 'Updated project', displayOrder: 20 });
    expect(edited.id).toBe(created.id);
    expect(edited.revision).toBe(3);
    await gateway.save({ ...edited, status: 'draft' });
    await assertFails(getDoc(doc(db(), 'projects', created.id)));
  });
  it('keeps drafts out of public queries and rejects unconstrained listing', async () => {
    await editor().save({ ...publishedProjects[0], revision: 0 });
    await editor().save({ ...draftProject, revision: 0 });
    const visible = await assertSucceeds(
      getDocs(query(collection(db(), 'projects'), where('status', '==', 'published'), limit(100))),
    );
    expect(visible.docs.map((entry) => entry.id)).toEqual([publishedProjects[0].id]);
    await assertFails(getDocs(query(collection(db(), 'projects'), limit(100))));
    await assertFails(
      getDocs(query(collection(db(), 'projects'), where('status', '==', 'published'), limit(101))),
    );
    expect(await editor().list()).toHaveLength(2);
  });
  it('rejects invalid publication even if a client bypasses the application schema', async () => {
    const database = db('maintainer');
    for (const invalid of [
      { ...publishedProjects[0], description: '   ' },
      { ...publishedProjects[0], images: [] },
      { ...publishedProjects[0], images: [{ url: '/favicon.svg', alt: '' }] },
      { ...publishedProjects[0], images: [{ url: 'javascript:alert(1)', alt: 'Unsafe' }] },
      { ...publishedProjects[0], title: 'x'.repeat(121) },
      { ...publishedProjects[0], category: 'Unknown' },
      { ...publishedProjects[0], hiddenSecret: 'not allowed' },
    ]) {
      const batch = writeBatch(database);
      batch.set(doc(database, 'projects', invalid.id), invalid);
      batch.set(doc(database, 'projectSlugs', invalid.slug), { projectId: invalid.id });
      await assertFails(batch.commit());
    }
  });
  it('enforces slug uniqueness atomically and releases an old slug on rename', async () => {
    const gateway = editor();
    const first = await gateway.save({ ...publishedProjects[0], revision: 0 });
    await expect(
      gateway.save({ ...publishedProjects[1], slug: first.slug, revision: 0 }),
    ).rejects.toThrow('another project');
    const renamed = await gateway.save({ ...first, slug: 'renamed-brand' });
    expect(renamed.id).toBe(first.id);
    await expect(
      gateway.save({ ...publishedProjects[1], slug: first.slug, revision: 0 }),
    ).resolves.toMatchObject({ slug: first.slug });
  });
  it('rejects stale edits instead of silently overwriting another maintainer', async () => {
    const gateway = editor();
    const first = await gateway.save({ ...publishedProjects[0], revision: 0 });
    await gateway.save({ ...first, title: 'A newer update' });
    await expect(gateway.save({ ...first, title: 'A stale update' })).rejects.toThrow(
      'another session',
    );
    expect((await gateway.list())[0].title).toBe('A newer update');
  });
  it('denies publishing without a slug reservation and denies transferring an occupied slug', async () => {
    const first = await editor().save({ ...publishedProjects[0], revision: 0 });
    await assertFails(
      setDoc(doc(db('maintainer'), 'projects', publishedProjects[1].id), publishedProjects[1]),
    );
    await assertFails(
      setDoc(doc(db('maintainer'), 'projectSlugs', first.slug), {
        projectId: publishedProjects[1].id,
      }),
    );
  });
  it('revokes editing immediately when the maintainer allowlist is disabled', async () => {
    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'projectMaintainers', 'maintainer'), { active: false });
    });
    await expect(editor().save({ ...publishedProjects[0], revision: 0 })).rejects.toThrow(
      'could not be saved',
    );
  });
});

it('serves only valid published content through the actual anonymous REST provider', async () => {
  await editor().save({ ...publishedProjects[0], revision: 0 });
  await editor().save({ ...draftProject, revision: 0 });
  const { createFirestoreProjectGateway } =
    await import('@/features/work/infrastructure/firestoreProjects.server');
  expect(
    (await createFirestoreProjectGateway().listPublished()).map((project) => project.id),
  ).toEqual([publishedProjects[0].id]);
});

it('accepts six images within rule evaluation limits and rejects seven', async () => {
  const images = Array.from({ length: 6 }, (_, index) => ({
    url: `https://images.example.com/project-${index}.jpg`,
    alt: `Project visual ${index + 1}`,
  }));
  const project = await editor().save({ ...publishedProjects[0], revision: 0, images });
  expect(project.images).toHaveLength(6);
  const updated = await editor().save({
    ...project,
    title: 'Updated six-image project',
    slug: 'six-image-project',
  });
  expect(updated.revision).toBe(2);
  const database = db('maintainer');
  const invalid = { ...updated, revision: updated.revision + 1, images: [...images, images[0]] };
  await assertFails(setDoc(doc(database, 'projects', project.id), invalid));
  await expect(editor('outsider').list()).rejects.toThrow();
});

it('archives and restores content without exposing hidden states publicly', async () => {
  const gateway = editor();
  const published = await gateway.save({ ...publishedProjects[0], revision: 0 });
  const archived = await gateway.save({ ...published, status: 'archived' });
  expect(archived.images).toEqual(published.images);
  await assertFails(getDoc(doc(db(), 'projects', archived.id)));
  await assertFails(
    getDocs(query(collection(db(), 'projects'), where('status', '==', 'archived'), limit(100))),
  );
  const { createFirestoreProjectGateway } =
    await import('@/features/work/infrastructure/firestoreProjects.server');
  expect(await createFirestoreProjectGateway().listPublished()).toEqual([]);
  await expect(gateway.save({ ...archived, status: 'published' })).rejects.toThrow('Restore');
  await assertFails(
    setDoc(doc(db('maintainer'), 'projects', archived.id), {
      ...archived,
      status: 'published',
      revision: archived.revision + 1,
    }),
  );
  const draft = await gateway.save({ ...archived, status: 'draft' });
  await assertFails(getDoc(doc(db(), 'projects', draft.id)));
  await gateway.save({ ...draft, status: 'published' });
  expect(await createFirestoreProjectGateway().listPublished()).toHaveLength(1);
});

it('deletes only archived projects atomically while preserving another project using the same image', async () => {
  const gateway = editor();
  const first = await gateway.save({ ...publishedProjects[0], revision: 0 });
  const second = await gateway.save({ ...publishedProjects[1], revision: 0, images: first.images });
  await expect(gateway.remove(first)).rejects.toThrow('Archive');
  const archived = await gateway.save({ ...first, status: 'archived' });
  const database = db('maintainer');
  // Neither half of the delete transaction is permitted by itself.
  await assertFails(deleteDoc(doc(database, 'projects', archived.id)));
  await assertFails(deleteDoc(doc(database, 'projectSlugs', archived.slug)));
  await assertFails(deleteDoc(doc(db(), 'projects', archived.id)));
  await assertFails(deleteDoc(doc(db('outsider'), 'projects', archived.id)));
  await gateway.remove(archived);
  expect((await getDoc(doc(database, 'projects', archived.id))).exists()).toBe(false);
  expect((await getDoc(doc(database, 'projectSlugs', archived.slug))).exists()).toBe(false);
  expect((await getDoc(doc(db(), 'projects', second.id))).data()?.images).toEqual(first.images);
  expect(await gateway.list()).toHaveLength(1);
});

it('does not delete or overwrite a project restored in a newer session', async () => {
  const gateway = editor();
  const archived = await gateway.save({ ...draftProject, status: 'archived', revision: 0 });
  await gateway.save({ ...archived, status: 'draft' });
  await expect(gateway.remove(archived)).rejects.toThrow('another session');
  expect((await gateway.list())[0].status).toBe('draft');
});

it('rejects update bypasses, missing fields, type changes and identity changes', async () => {
  const saved = await editor().save({ ...publishedProjects[0], revision: 0 });
  for (const patch of [
    { title: 'x'.repeat(1000000) },
    { title: 10 },
    { id: publishedProjects[1].id },
    { revision: -1 },
    { status: 'deleted' },
    { extra: true },
  ]) {
    await assertFails(
      setDoc(doc(db('maintainer'), 'projects', saved.id), {
        ...saved,
        revision: saved.revision + 1,
        ...patch,
      }),
    );
  }
  const { title: _title, ...missingTitle } = saved;
  await assertFails(
    setDoc(doc(db('maintainer'), 'projects', saved.id), {
      ...missingTitle,
      revision: saved.revision + 1,
    }),
  );
});

it('rejects deletion confirmation for an unsaved slug change', async () => {
  const gateway = editor();
  const archived = await gateway.save({ ...draftProject, status: 'archived', revision: 0 });
  await expect(gateway.remove({ ...archived, slug: 'unsaved-new-slug' })).rejects.toThrow(
    'slug changes',
  );
  expect((await gateway.list())[0].slug).toBe(archived.slug);
});

it('allows only maintainers to change the fixed public section setting with valid revisions', async () => {
  const { createProjectSectionSettingsGateway } =
    await import('@/features/work/infrastructure/firebaseProjectSection.client');
  const gateway = createProjectSectionSettingsGateway(db('maintainer'));
  const reference = doc(db('maintainer'), 'siteSettings', 'projects');
  expect(await gateway.read()).toEqual({ enabled: false, revision: 0 });
  await assertFails(setDoc(doc(db(), 'siteSettings', 'projects'), { enabled: true, revision: 1 }));
  await assertFails(
    setDoc(doc(db('outsider'), 'siteSettings', 'projects'), { enabled: true, revision: 1 }),
  );
  const saved = await gateway.save({ enabled: true, revision: 0 });
  expect(saved).toEqual({ enabled: true, revision: 1 });
  expect((await getDoc(doc(db(), 'siteSettings', 'projects'))).data()).toEqual(saved);
  await assertFails(getDocs(collection(db(), 'siteSettings')));
  await assertFails(setDoc(reference, { ...saved, enabled: 'true', revision: 2 }));
  await assertFails(setDoc(reference, { ...saved, secret: 'not allowed', revision: 2 }));
  await assertFails(setDoc(reference, { revision: 2 }));
  await assertFails(setDoc(reference, { enabled: true, revision: -1 }));
  await assertFails(setDoc(doc(db('maintainer'), 'siteSettings', 'other'), saved));
  await assertFails(deleteDoc(reference));
  await gateway.save({ ...saved, enabled: false });
  await expect(gateway.save({ ...saved, enabled: true })).rejects.toThrow('another session');
  const { createProjectSectionSettingsReader } =
    await import('@/features/work/infrastructure/firestoreProjects.server');
  expect(await createProjectSectionSettingsReader().read()).toEqual({
    enabled: false,
    revision: 2,
  });
});

it('denies every anonymous/outsider mutation and prevents administrator role self-escalation', async () => {
  const saved = await editor().save({ ...publishedProjects[0], revision: 0 });
  for (const database of [db(), db('outsider')]) {
    await assertFails(
      setDoc(doc(database, 'projects', saved.id), {
        ...saved,
        title: 'Unauthorized change',
        revision: saved.revision + 1,
      }),
    );
    await assertFails(deleteDoc(doc(database, 'projects', saved.id)));
    await assertFails(
      setDoc(doc(database, 'projectSlugs', saved.slug), { projectId: publishedProjects[1].id }),
    );
    await assertFails(deleteDoc(doc(database, 'projectSlugs', saved.slug)));
    await assertFails(
      setDoc(doc(database, 'siteSettings', 'projects'), { enabled: false, revision: 1 }),
    );
    await assertFails(getDoc(doc(database, 'projectMaintainers', 'maintainer')));
    await assertFails(getDoc(doc(database, 'projectSlugs', saved.slug)));
  }
  await assertFails(
    setDoc(doc(db('maintainer'), 'projectMaintainers', 'outsider'), { active: true }),
  );
  await assertFails(getDocs(collection(db('maintainer'), 'projectSlugs')));
  await assertFails(getDoc(doc(db('maintainer'), 'projects', saved.id, 'private', 'nested')));
});

it('rejects anonymous-provider sessions even if their UID appears on the administrator allowlist', async () => {
  const database = environment
    .authenticatedContext('maintainer', { firebase: { sign_in_provider: 'anonymous' } })
    .firestore() as unknown as Firestore;
  await assertFails(
    setDoc(doc(database, 'siteSettings', 'projects'), { enabled: true, revision: 1 }),
  );
  await assertFails(
    setDoc(doc(database, 'projects', publishedProjects[0].id), publishedProjects[0]),
  );
});

it('requires atomic old-slug cleanup on rename and validates bounded reservation identifiers', async () => {
  const saved = await editor().save({ ...publishedProjects[0], revision: 0 });
  const database = db('maintainer');
  const batch = writeBatch(database);
  batch.set(doc(database, 'projects', saved.id), {
    ...saved,
    slug: 'new-slug',
    revision: saved.revision + 1,
  });
  batch.set(doc(database, 'projectSlugs', 'new-slug'), { projectId: saved.id });
  await assertFails(batch.commit());
  for (const projectId of ['x'.repeat(10000), '../private', 99])
    await assertFails(setDoc(doc(database, 'projectSlugs', 'invalid'), { projectId }));
  await expect(editor().save({ ...saved, slug: 'clean-rename' })).resolves.toMatchObject({
    slug: 'clean-rename',
  });
});

it('does not authorize a different Firebase Auth tenant through a matching default-tenant UID', async () => {
  // The test SDK's nested type omits tenant; the emulator supports the real Firebase claim.
  const claims = { firebase: { sign_in_provider: 'password' as const, tenant: 'other-tenant' } };
  const database = environment
    .authenticatedContext('maintainer', claims)
    .firestore() as unknown as Firestore;
  await assertFails(
    setDoc(doc(database, 'siteSettings', 'projects'), { enabled: true, revision: 1 }),
  );
  await assertFails(
    setDoc(doc(database, 'projects', publishedProjects[0].id), publishedProjects[0]),
  );
});
