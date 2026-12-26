import { publishedProjects, draftProject } from '../tests/fixtures/projects.ts';
import {
  withFirestoreEmulator,
  runNode,
  demoProjectId,
  emulatorHost,
} from './firestore-emulator.mjs';
function value(input) {
  if (typeof input === 'string') return { stringValue: input };
  if (typeof input === 'number') return { integerValue: String(input) };
  if (Array.isArray(input)) return { arrayValue: { values: input.map(value) } };
  return { mapValue: { fields: fields(input) } };
}
function fields(input) {
  return Object.fromEntries(Object.entries(input).map(([key, entry]) => [key, value(entry)]));
}
await withFirestoreEmulator(async (env) => {
  // Owner authorization exists only in this loopback demo emulator. Never seed a live project.
  const invalid = {
    ...publishedProjects[0],
    id: '55555555-5555-4555-8555-555555555555',
    title: 'Invalid published content never expose',
    slug: 'invalid-project',
    images: [],
  };
  for (const project of [...publishedProjects, draftProject, invalid]) {
    const response = await fetch(
      `http://${emulatorHost}/v1/projects/${demoProjectId}/databases/(default)/documents/projects/${project.id}`,
      {
        method: 'PATCH',
        headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: fields(project) }),
      },
    );
    if (!response.ok) throw new Error('Could not seed isolated project fixtures.');
  }
  const setting = await fetch(
    `http://${emulatorHost}/v1/projects/${demoProjectId}/databases/(default)/documents/siteSettings/projects`,
    {
      method: 'PATCH',
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: { enabled: { booleanValue: true }, revision: { integerValue: '1' } },
      }),
    },
  );
  if (!setting.ok) throw new Error('Could not seed isolated section setting.');
  await runNode(['node_modules/@playwright/test/cli.js', 'test'], env);
});
