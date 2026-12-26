'use client';
import { useEffect, useRef, useState } from 'react';
import type { ProjectSectionSettings } from '../../domain/projectSection';
import { createProjectSectionSettingsGateway } from '../../infrastructure/firebaseProjectSection.client';
import { ProjectEditError } from '../../infrastructure/firebaseProjects.client';
export function ProjectSectionControl({ disabled = false }: { disabled?: boolean }) {
  const [settings, setSettings] = useState<ProjectSectionSettings | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const inFlight = useRef(false);
  const mounted = useRef(false);
  async function perform(toggle: boolean) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const gateway = createProjectSectionSettingsGateway();
      const result =
        toggle && settings
          ? await gateway.save({ ...settings, enabled: !settings.enabled })
          : await gateway.read();
      if (!mounted.current) return;
      setSettings(result);
      if (toggle)
        setNotice(
          result.enabled
            ? 'Section enabled. Reload the website; it appears when published projects are available.'
            : 'Section disabled. Reload the website to remove the section and its navigation links.',
        );
    } catch (failure) {
      if (mounted.current)
        setError(
          failure instanceof ProjectEditError
            ? failure.message
            : toggle
              ? 'Could not save section visibility. The previous setting is retained; please retry.'
              : 'Could not read section visibility. Reload the setting to retry.',
        );
    } finally {
      inFlight.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  useEffect(() => {
    let active = true;
    mounted.current = true;
    inFlight.current = true;
    async function initialize() {
      try {
        const initial = await createProjectSectionSettingsGateway().read();
        if (active) setSettings(initial);
      } catch {
        if (active) setError('Could not read section visibility. Reload the setting to retry.');
      } finally {
        if (active) {
          inFlight.current = false;
          setBusy(false);
        }
      }
    }
    void initialize();
    return () => {
      active = false;
      mounted.current = false;
    };
  }, []);
  return (
    <section className="project-editor" aria-label="Homepage project section" aria-busy={busy}>
      <h2>Homepage project section</h2>
      <p>
        {settings
          ? settings.enabled
            ? 'Enabled. The section appears only when published projects are available.'
            : 'Disabled. The section and its navigation links are hidden.'
          : 'Load the setting before changing visibility.'}
      </p>
      <p>
        This does not change individual project publication. Missing settings or unavailable
        Firebase hide this section on new page requests.
      </p>
      <div className="project-editor-actions">
        <button
          type="button"
          disabled={disabled || busy || !settings}
          onClick={() => void perform(true)}
        >
          {settings?.enabled ? 'Hide project section' : 'Show project section'}
        </button>
        <button type="button" disabled={disabled || busy} onClick={() => void perform(false)}>
          Reload section setting
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
