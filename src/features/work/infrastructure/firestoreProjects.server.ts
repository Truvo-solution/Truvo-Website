import 'server-only';
import { reportServerFailure } from '@/shared/lib/monitoring/report.server';
import { getFirebaseServerConfig } from '@/shared/config/firebase.server';
import {
  MAX_PROJECTS,
  selectPublishedProjects,
  type ProjectDocument,
  type ProjectReadGateway,
} from '@/features/work/domain/project';

import {
  projectSectionSettingsSchema,
  type ProjectSectionSettingsReader,
} from '../domain/projectSection';

type FirestoreValue = {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  mapValue?: { fields?: Record<string, FirestoreValue> };
  arrayValue?: { values?: FirestoreValue[] };
};
export function decodeFirestoreValue(value: FirestoreValue): unknown {
  if ('booleanValue' in value) return value.booleanValue;
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('mapValue' in value)
    return Object.fromEntries(
      Object.entries(value.mapValue?.fields || {}).map(([key, field]) => [
        key,
        decodeFirestoreValue(field),
      ]),
    );
  if ('arrayValue' in value) return (value.arrayValue?.values || []).map(decodeFirestoreValue);
  return undefined;
}
export async function readFirebaseJson(response: Response, maxBytes = 1500000): Promise<unknown> {
  if (!response.body) throw new Error('Empty project response.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let result = '';
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new Error('Project response exceeded the content limit.');
      }
      result += decoder.decode(chunk.value, { stream: true });
    }
    return JSON.parse(result + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}
export function createFirestoreProjectGateway(): ProjectReadGateway {
  return {
    async listPublished() {
      try {
        const { projectId, firestoreOrigin } = getFirebaseServerConfig(process.env, {
          allowFirestoreEmulator: true,
        });
        const documentsPath = `projects/${projectId}/databases/(default)/documents`;
        const documents: ProjectDocument[] = [];
        let after: string | undefined;
        const signal = AbortSignal.timeout(8000);
        while (true) {
          const response = await fetch(
            `${firestoreOrigin || 'https://firestore.googleapis.com'}/v1/${documentsPath}:runQuery`,
            {
              method: 'POST',
              cache: 'no-store',
              redirect: 'error',
              signal,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                structuredQuery: {
                  from: [{ collectionId: 'projects' }],
                  where: {
                    fieldFilter: {
                      field: { fieldPath: 'status' },
                      op: 'EQUAL',
                      value: { stringValue: 'published' },
                    },
                  },
                  orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }],
                  limit: 100,
                  ...(after
                    ? { startAt: { values: [{ referenceValue: after }], before: false } }
                    : {}),
                },
              }),
            },
          );
          if (!response.ok) throw new Error('Project content is unavailable.');
          const rows = await readFirebaseJson(response);
          if (!Array.isArray(rows)) throw new Error('Invalid project response.');
          const page = rows.flatMap((row) => {
            const document = row?.document;
            if (!document) return [];
            if (
              typeof document.name !== 'string' ||
              !document.name.startsWith(`${documentsPath}/projects/`) ||
              document.name.slice(`${documentsPath}/projects/`.length).includes('/') ||
              !document.fields
            )
              throw new Error('Invalid project document.');
            return [
              {
                name: document.name as string,
                id: document.name.split('/').at(-1) as string,
                data: Object.fromEntries(
                  Object.entries(document.fields as Record<string, FirestoreValue>).map(
                    ([key, value]) => [key, decodeFirestoreValue(value)],
                  ),
                ),
              },
            ];
          });
          documents.push(...page.map(({ id, data }) => ({ id, data })));
          if (documents.length > MAX_PROJECTS)
            throw new Error('Project catalogue exceeds the supported limit.');
          if (page.length < 100) break;
          after = page.at(-1)?.name;
        }
        // Every public request rechecks publication; hidden/deleted records cannot survive in an edge cache.
        return selectPublishedProjects(documents).map((project) => ({
          id: project.id,
          data: project,
        }));
      } catch (error) {
        await reportServerFailure('content.catalogue', error);
        throw error;
      }
    },
  };
}

export function createProjectSectionSettingsReader(): ProjectSectionSettingsReader {
  return {
    async read() {
      const { projectId, firestoreOrigin } = getFirebaseServerConfig(process.env, {
        allowFirestoreEmulator: true,
      });
      const response = await fetch(
        (firestoreOrigin || 'https://firestore.googleapis.com') +
          '/v1/projects/' +
          projectId +
          '/databases/(default)/documents/siteSettings/projects',
        { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000) },
      );
      if (response.status === 404) return { enabled: false, revision: 0 };
      if (!response.ok) throw new Error('Project section configuration is unavailable.');
      const raw = (await readFirebaseJson(response)) as { fields?: Record<string, FirestoreValue> };
      const setting = projectSectionSettingsSchema.parse(
        Object.fromEntries(
          Object.entries(raw.fields || {}).map(([key, value]) => [
            key,
            decodeFirestoreValue(value),
          ]),
        ),
      );
      if (setting.revision < 1) throw new Error('Project section configuration is invalid.');
      return setting;
    },
  };
}
