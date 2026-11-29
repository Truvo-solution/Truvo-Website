/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup/vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.{ts,mjs}'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'html', 'json-summary', 'lcov'],
      reportsDirectory: 'coverage',
      include: ['src/**/*.{ts,tsx}', 'scripts/**/*.mjs'],
      exclude: ['**/*.test.*', 'src/env.d.ts'],
      // Ratchet (see docs/TESTING.md): enforced for modules under test today.
      // The global 80 % gate is switched on in P7 once the 3D and section modules are rebuilt.
      thresholds: {
        'src/lib/utils.ts': { statements: 90, branches: 90, functions: 90, lines: 90 },
        'src/lib/qualityProfile.ts': { statements: 90, branches: 85, functions: 90, lines: 90 },
        'scripts/lib/**': { statements: 90, branches: 90, functions: 90, lines: 90 },
        'src/content/**': { statements: 90, branches: 90, functions: 90, lines: 90 },
        'src/features/approach/stages.ts': {
          statements: 100,
          branches: 100,
          functions: 100,
          lines: 100,
        },
        'src/shared/**': { statements: 90, branches: 90, functions: 90, lines: 90 },
        'src/components/Header.tsx': { statements: 90, branches: 80, functions: 90, lines: 90 },
        // GSAP matchMedia callbacks never run in jsdom; they are exercised by the e2e browser runs.
        'src/features/page/**': { statements: 75, branches: 85, functions: 50, lines: 75 },
      },
    },
  },
});
