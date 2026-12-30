import { defineConfig } from 'vitest/config'

// Separate from vite.config.ts so tests don't load the PWA/React plugins.
export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
})
