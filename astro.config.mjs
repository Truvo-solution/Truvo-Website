// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// Static output. A server adapter is added in P4 together with the contact API.
export default defineConfig({
  output: 'static',
  integrations: [react()],
  server: {
    // Bind to localhost only; do not expose the dev server on the LAN (audit A-18).
    host: '127.0.0.1',
  },
  build: {
    inlineStylesheets: 'auto',
  },
  vite: {
    // TEMPORARY (removed in P4): keeps the legacy client-side form endpoint readable.
    envPrefix: ['PUBLIC_', 'VITE_'],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three')) return 'three';
            if (id.includes('node_modules/gsap')) return 'gsap';
            return undefined;
          },
        },
      },
    },
  },
});
