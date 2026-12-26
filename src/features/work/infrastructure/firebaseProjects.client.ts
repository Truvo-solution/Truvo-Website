'use client';
import {
  collection,
  doc,
  getDocs,
  documentId,
  limit,
  orderBy,
  query,
  runTransaction,
  startAfter,
  type Firestore,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';
import { getFirebaseBrowserApp } from '@/shared/lib/firebase/browser.client';
import {
  MAX_PROJECTS,
  projectSchema,
  type Project,
  type ProjectEditGateway,
} from '@/features/work/domain/project';

export class ProjectEditError extends Error {}
export function createProjectEditorGateway(
  database: Firestore = getFirestore(getFirebaseBrowserApp()),
): ProjectEditGateway {
  return {
    async list() {
      const projects: Project[] = [];
      let cursor: QueryDocumentSnapshot | undefined;
      while (true) {
        const page = await getDocs(
          query(
            collection(database, 'projects'),
            orderBy(documentId()),
            ...(cursor ? [startAfter(cursor)] : []),
            limit(100),
          ),
        );
        for (const entry of page.docs) {
          const parsed = projectSchema.safeParse(entry.data());
          if (!parsed.success || parsed.data.id !== entry.id)
            throw new ProjectEditError(
              'A stored project is invalid. Ask an administrator to repair it as a draft.',
            );
          projects.push(parsed.data);
        }
        if (projects.length > MAX_PROJECTS)
          throw new ProjectEditError('The catalogue exceeds the supported project limit.');
        if (page.size < 100) break;
        cursor = page.docs.at(-1);
      }
      return projects.sort(
        (a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id, 'en'),
      );
    },
    async remove(input) {
      const project = projectSchema.parse(input);
      if (project.status !== 'archived' || project.revision < 1)
        throw new ProjectEditError('Archive and save this project before deleting it.');
      try {
        await runTransaction(database, async (transaction) => {
          const reference = doc(database, 'projects', project.id);
          const current = await transaction.get(reference);
          if (
            !current.exists() ||
            current.data().revision !== project.revision ||
            current.data().status !== 'archived'
          )
            throw new ProjectEditError(
              'This project changed in another session. Reload the catalogue before deleting.',
            );
          if (current.data().slug !== project.slug)
            throw new ProjectEditError(
              'Save or discard slug changes before deleting this project.',
            );
          const slugReference = doc(database, 'projectSlugs', current.data().slug);
          const slug = await transaction.get(slugReference);
          if (!slug.exists() || slug.data().projectId !== project.id)
            throw new ProjectEditError(
              'The slug reservation needs administrator repair before deletion.',
            );
          transaction.delete(reference);
          transaction.delete(slugReference);
        });
      } catch (failure) {
        if (failure instanceof ProjectEditError) throw failure;
        throw new ProjectEditError(
          'The project could not be deleted. Check access and connectivity, then try again.',
        );
      }
    },
    async save(input) {
      const project = projectSchema.parse(input);
      try {
        return await runTransaction(database, async (transaction) => {
          const reference = doc(database, 'projects', project.id);
          const current = await transaction.get(reference);
          if ((current.exists() ? current.data().revision : 0) !== project.revision)
            throw new ProjectEditError(
              'This project changed in another session. Reload the catalogue before saving; your current fields are still visible.',
            );
          const slugReference = doc(database, 'projectSlugs', project.slug);
          const slug = await transaction.get(slugReference);
          if (slug.exists() && slug.data().projectId !== project.id)
            throw new ProjectEditError(
              'This slug belongs to another project. Choose a unique slug.',
            );
          if (
            current.exists() &&
            current.data().status === 'archived' &&
            project.status === 'published'
          )
            throw new ProjectEditError(
              'Restore the archived project to draft before publishing it.',
            );
          const saved = { ...project, revision: project.revision + 1 };
          transaction.set(reference, saved);
          transaction.set(slugReference, { projectId: project.id });
          if (current.exists() && current.data().slug !== project.slug)
            transaction.delete(doc(database, 'projectSlugs', current.data().slug));
          return saved;
        });
      } catch (error) {
        if (error instanceof ProjectEditError) throw error;
        throw new ProjectEditError(
          'The project could not be saved. Check maintainer access and connectivity, then try again. Your input is retained.',
        );
      }
    },
  };
}
