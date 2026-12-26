'use client';
import { doc, getDoc, getFirestore, runTransaction, type Firestore } from 'firebase/firestore';
import { getFirebaseBrowserApp } from '@/shared/lib/firebase/browser.client';
import {
  projectSectionSettingsSchema,
  type ProjectSectionSettingsGateway,
} from '../domain/projectSection';
import { ProjectEditError } from './firebaseProjects.client';
export function createProjectSectionSettingsGateway(
  database: Firestore = getFirestore(getFirebaseBrowserApp()),
): ProjectSectionSettingsGateway {
  const reference = doc(database, 'siteSettings', 'projects');
  return {
    async read() {
      const snapshot = await getDoc(reference);
      if (!snapshot.exists()) return { enabled: false, revision: 0 };
      const settings = projectSectionSettingsSchema.parse(snapshot.data());
      if (settings.revision < 1)
        throw new ProjectEditError('The project section setting needs administrator repair.');
      return settings;
    },
    async save(input) {
      const settings = projectSectionSettingsSchema.parse(input);
      try {
        return await runTransaction(database, async (transaction) => {
          const current = await transaction.get(reference);
          if ((current.exists() ? current.data().revision : 0) !== settings.revision)
            throw new ProjectEditError(
              'The section setting changed in another session. Reload the section setting before trying again.',
            );
          const saved = { enabled: settings.enabled, revision: settings.revision + 1 };
          transaction.set(reference, saved);
          return saved;
        });
      } catch (failure) {
        if (failure instanceof ProjectEditError) throw failure;
        throw new ProjectEditError(
          'Could not save section visibility. The previous setting is retained; check access and connectivity, then retry.',
        );
      }
    },
  };
}
