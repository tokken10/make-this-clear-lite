import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    // Default environment for unit tests (no DOM needed).
    environment: 'node',
    // Include both .ts and .tsx test files.
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    // Extends vitest's expect with @testing-library/jest-dom matchers.
    // Applied globally so jest-dom works in both node and jsdom environments.
    setupFiles: ['./src/test-setup.ts'],
  },
});
