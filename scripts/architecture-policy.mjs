/** Paths are repository-relative, normalized to forward slashes. */
export function checkDependency(source, target) {
  const from = source.split('/');
  const to = target.split('/');
  if (from[1] === 'shared' && to[1] !== 'shared') {
    return 'Shared code cannot depend on features, widgets, or routes.';
  }
  if (from[1] === 'features') {
    if (['app', 'widgets'].includes(to[1]))
      return 'Features cannot depend on composition or routes.';
    if (to[1] === 'features' && from[2] !== to[2])
      return 'Features must remain independent; compose them in a widget.';
    const layer = from[3];
    if (layer === 'domain' && !(to[1] === 'features' && to[3] === 'domain')) {
      return 'Domain code can depend only on its own domain.';
    }
    if (
      layer === 'application' &&
      to[1] === 'features' &&
      !['domain', 'application'].includes(to[3])
    ) {
      return 'Application code must use domain ports, not concrete infrastructure or UI.';
    }
    if (
      layer === 'infrastructure' &&
      to[1] === 'features' &&
      !['domain', 'infrastructure'].includes(to[3])
    ) {
      return 'Infrastructure implements domain contracts without importing application state or UI.';
    }
  }
  if (['app', 'widgets'].includes(from[1]) && ['features', 'widgets'].includes(to[1])) {
    const sameWidget = from[1] === 'widgets' && to[1] === 'widgets' && from[2] === to[2];
    if (!sameWidget && target !== `src/${to[1]}/${to[2]}/index.ts`) {
      return 'Composition must import a module public API, not its internals.';
    }
  }
  return null;
}

/** Runtime boundaries complement Next.js's transitive server-only import guard. */
export function checkRuntimeImport(source, { client, serverOnly }, specifier) {
  if (specifier.startsWith('@sentry/') && !source.startsWith('src/shared/lib/monitoring/'))
    return 'Use the privacy-filtered shared monitoring adapters instead of importing a monitoring SDK directly.';
  if (client && (specifier === 'server-only' || /\.server(?:\.[cm]?[jt]sx?)?$/.test(specifier))) {
    return 'Client modules cannot import server-only integrations.';
  }
  if (specifier === 'firebase-admin' || specifier.startsWith('firebase-admin/')) {
    if (client || !/\.server\.tsx?$/.test(source) || !serverOnly) {
      return 'Firebase Admin imports require a .server.ts module with the server-only marker.';
    }
  }
  if ((specifier === 'firebase' || specifier.startsWith('firebase/')) && !client) {
    return 'Firebase browser SDK imports require an explicit use client boundary; use Firebase Admin on the server.';
  }
  return null;
}
