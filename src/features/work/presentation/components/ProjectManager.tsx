'use client';
import { useRef, useState, type FormEvent } from 'react';
import {
  getAuth,
  inMemoryPersistence,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { ZodError } from 'zod';
import { MonitoringTestControl } from '@/shared/ui/MonitoringTestControl';
import { ProjectSectionControl } from './ProjectSectionControl';
import { getFirebaseBrowserApp } from '@/shared/lib/firebase/browser.client';
import { verifyContentAdministrator } from '@/features/work/infrastructure/contentAccess.client';
import { FirebaseConfigurationError } from '@/shared/config/firebase';
import {
  createProjectEditorGateway,
  ProjectEditError,
} from '@/features/work/infrastructure/firebaseProjects.client';
import {
  deleteProject,
  ProjectDeletionError,
  saveProject,
} from '@/features/work/application/projects';
import {
  projectCategories,
  type Project,
  type ProjectEditGateway,
} from '@/features/work/domain/project';

export function ProjectManager() {
  const gateway = useRef<ProjectEditGateway | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [selected, setSelected] = useState<Project | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  async function login(event: FormEvent) {
    event.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const auth = getAuth(getFirebaseBrowserApp());
      await setPersistence(auth, inMemoryPersistence);
      const credentials = await signInWithEmailAndPassword(auth, email, password);
      const provider = createProjectEditorGateway();
      try {
        await verifyContentAdministrator(await credentials.user.getIdToken());
        setProjects(await provider.list());
      } catch {
        await signOut(auth);
        throw new Error('No maintainer access.');
      }
      gateway.current = provider;
      setSignedIn(true);
    } catch (failure) {
      setError(
        failure instanceof FirebaseConfigurationError
          ? failure.message
          : 'Unable to open the editor. Check your credentials, maintainer allowlist and Firebase setup.',
      );
    } finally {
      setPassword('');
      busyRef.current = false;
      setBusy(false);
    }
  }
  async function logout() {
    try {
      await signOut(getAuth(getFirebaseBrowserApp()));
    } catch {
      setError('Sign out failed. Close this tab to clear the in-memory session.');
      return;
    }
    gateway.current = null;
    setSignedIn(false);
    setSelected(null);
    setProjects([]);
    setNotice('');
    setError('');
  }
  async function reload() {
    if (busyRef.current || !gateway.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      setProjects(await gateway.current.list());
      setNotice('Catalogue reloaded. Select the current project before editing again.');
    } catch {
      setError('Could not reload the catalogue. Your current fields are retained.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  function update<K extends keyof Project>(key: K, value: Project[K]) {
    if (busyRef.current) return;
    setDeleteConfirmation('');
    setSelected((current) => (current ? { ...current, [key]: value } : current));
    setError('');
    setNotice('');
  }
  async function save(status: Project['status']) {
    if (busyRef.current || !gateway.current || !selected) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await saveProject({ ...selected, status }, gateway.current);
      setSelected(saved);
      setDeleteConfirmation('');
      setProjects((current) =>
        [...current.filter((item) => item.id !== saved.id), saved].sort(
          (a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id, 'en'),
        ),
      );
      setNotice(
        status === 'published'
          ? 'Published. Reload public pages to see the saved project.'
          : status === 'archived'
            ? 'Archived. This project is hidden from new public requests and its content is retained.'
            : 'Saved as a draft. This project is hidden from new public requests.',
      );
    } catch (failure) {
      setError(
        failure instanceof ZodError
          ? failure.issues[0]?.message || 'Check your fields.'
          : failure instanceof ProjectEditError
            ? failure.message
            : 'Could not save. Your input is retained; please try again.',
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  async function permanentlyDelete() {
    if (busyRef.current || !gateway.current || !selected) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await deleteProject(selected, deleteConfirmation, gateway.current);
      setProjects((current) => current.filter((project) => project.id !== selected.id));
      setSelected(null);
      setDeleteConfirmation('');
      setNotice(
        'Project permanently deleted. Its details URL now returns not found. Image files have been retained.',
      );
    } catch (failure) {
      setError(
        failure instanceof ProjectEditError || failure instanceof ProjectDeletionError
          ? failure.message
          : 'Could not delete. Your project is retained; reload the catalogue and try again.',
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  return (
    <main id="main" className="section-pad container section-dark project-manager">
      <a href="/">Back to website</a>
      <h1>Manage projects</h1>
      <p>
        Only allowlisted maintainers can edit this Firebase environment. Credentials are kept in
        memory for this session.
      </p>
      {!signedIn ? (
        <form onSubmit={login} className="project-editor">
          <label>
            Email
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={busy}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy}
              required
            />
          </label>
          <button type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      ) : (
        <>
          <ProjectSectionControl disabled={busy} />
          <MonitoringTestControl
            disabled={busy}
            getToken={async () => {
              const user = getAuth(getFirebaseBrowserApp()).currentUser;
              if (!user) throw new Error('Sign in again.');
              return user.getIdToken();
            }}
          />
          <div className="project-editor-actions">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setDeleteConfirmation('');
                const id = crypto.randomUUID();
                setSelected({
                  id,
                  title: '',
                  description: '',
                  category: 'Brand',
                  images: [],
                  slug: `project-${id}`,
                  websiteUrl: '',
                  displayOrder: 0,
                  status: 'draft',
                  revision: 0,
                });
                setError('');
                setNotice('');
              }}
            >
              New project
            </button>
            <button type="button" disabled={busy} onClick={() => void reload()}>
              Reload catalogue
            </button>
            <button type="button" disabled={busy} onClick={() => void logout()}>
              Sign out
            </button>
          </div>
          <ul className="project-editor-list">
            {projects.map((project) => (
              <li key={project.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setDeleteConfirmation('');
                    setSelected(project);
                    setError('');
                    setNotice('');
                  }}
                >
                  {project.title} — {project.status}
                </button>
              </li>
            ))}
          </ul>
          {!projects.length && <p>No saved projects yet. Create your first draft.</p>}
          {selected && (
            <form
              className="project-editor"
              aria-busy={busy}
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void save('published');
              }}
            >
              <p>
                Stable ID: <code>{selected.id}</code> · Revision {selected.revision} ·{' '}
                {selected.status}
              </p>
              <label>
                Title
                <input
                  value={selected.title}
                  maxLength={120}
                  disabled={busy}
                  onChange={(event) => update('title', event.target.value)}
                />
              </label>
              <label>
                Description
                <textarea
                  value={selected.description}
                  maxLength={2000}
                  rows={5}
                  disabled={busy}
                  onChange={(event) => update('description', event.target.value)}
                />
              </label>
              <label>
                Category
                <select
                  value={selected.category}
                  disabled={busy}
                  onChange={(event) =>
                    update('category', event.target.value as Project['category'])
                  }
                >
                  {projectCategories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
              <label>
                URL slug
                <input
                  value={selected.slug}
                  placeholder="tastyigniter-demo"
                  maxLength={80}
                  disabled={busy}
                  onChange={(event) => update('slug', event.target.value)}
                />
              </label>
              <p>
                Use lowercase words separated by hyphens, such as tastyigniter-demo. This sets the
                project details page address; changing it changes that address.
              </p>
              <label>
                Website URL
                <input
                  type="url"
                  inputMode="url"
                  placeholder="https://tastyigniter.com/demo"
                  value={selected.websiteUrl || ''}
                  maxLength={2048}
                  disabled={busy}
                  onChange={(event) => update('websiteUrl', event.target.value)}
                />
              </label>
              <p>
                Enter the full HTTPS address. Visitors open it from the project title in a new tab.
                Leave it empty to use the project details page.
              </p>
              <label>
                Display order
                <input
                  type="number"
                  min={0}
                  max={999999}
                  step={1}
                  value={selected.displayOrder}
                  disabled={busy}
                  onChange={(event) => update('displayOrder', Number(event.target.value))}
                />
              </label>
              {selected.images.map((image, index) => (
                <fieldset key={index} disabled={busy}>
                  <legend>Image {index + 1}</legend>
                  <label>
                    Image URL {index + 1}
                    <input
                      value={image.url}
                      maxLength={1024}
                      onChange={(event) =>
                        update(
                          'images',
                          selected.images.map((entry, i) =>
                            i === index ? { ...entry, url: event.target.value } : entry,
                          ),
                        )
                      }
                    />
                  </label>
                  <label>
                    Alternative text {index + 1}
                    <input
                      value={image.alt}
                      maxLength={250}
                      onChange={(event) =>
                        update(
                          'images',
                          selected.images.map((entry, i) =>
                            i === index ? { ...entry, alt: event.target.value } : entry,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      update(
                        'images',
                        selected.images.filter((_, i) => i !== index),
                      )
                    }
                  >
                    Remove image {index + 1}
                  </button>
                </fieldset>
              ))}
              <p>
                Use public HTTPS images hosted on your chosen free image service, or existing site
                assets. Firebase Storage is not enabled.
              </p>
              <div className="project-editor-actions">
                <button
                  type="button"
                  disabled={busy || selected.images.length >= 6}
                  onClick={() => update('images', [...selected.images, { url: '', alt: '' }])}
                >
                  Add image
                </button>
                <button type="button" disabled={busy} onClick={() => void save('draft')}>
                  Save as draft / hide
                </button>
                <button
                  type="button"
                  disabled={busy || selected.status === 'archived'}
                  onClick={() => void save('archived')}
                >
                  Archive project
                </button>
                <button type="submit" disabled={busy || selected.status === 'archived'}>
                  {busy ? 'Saving…' : 'Publish project'}
                </button>
              </div>
              {selected.status === 'archived' && selected.revision >= 1 && (
                <fieldset disabled={busy}>
                  <legend>Permanent deletion</legend>
                  <p>
                    To publish again, restore this project using Save as draft / hide. Deletion
                    cannot be undone. Image files are retained because they may be used elsewhere.
                  </p>
                  <label>
                    Type the project slug to delete
                    <input
                      value={deleteConfirmation}
                      autoComplete="off"
                      onChange={(event) => setDeleteConfirmation(event.target.value)}
                    />
                  </label>
                  <p>
                    Confirmation slug: <code>{selected.slug}</code>
                  </p>
                  <button
                    type="button"
                    disabled={busy || deleteConfirmation !== selected.slug}
                    onClick={() => void permanentlyDelete()}
                  >
                    Permanently delete project
                  </button>
                </fieldset>
              )}
            </form>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {notice.startsWith('Published.') && selected && (
        <p>
          <a href={`/projects/${selected.slug}`} target="_blank" rel="noopener noreferrer">
            View published project
          </a>
          {' · '}
          <a href="/" target="_blank" rel="noopener noreferrer">
            View website
          </a>
        </p>
      )}
    </main>
  );
}
