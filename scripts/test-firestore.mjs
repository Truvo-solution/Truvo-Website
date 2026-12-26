import { withFirestoreEmulator, runNode } from './firestore-emulator.mjs';
await withFirestoreEmulator((env) =>
  runNode(['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.firestore.config.ts'], env),
);
