import { defineConfig } from 'vitest/config';

export default defineConfig({
  envDir: false,
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unitarios', environment: 'node',
          include: ['tests/**/*.test.ts'], exclude: ['tests/**/*.integration.test.ts'],
          clearMocks: true, restoreMocks: true,
        },
      },
      {
        extends: true,
        test: {
          name: 'integracion', environment: 'node',
          setupFiles: ['./tests/cargarEntornoPrueba.ts'],
          include: ['tests/**/*.integration.test.ts'], fileParallelism: false,
          testTimeout: 15000, hookTimeout: 15000,
        },
      },
    ],
    coverage: {
      provider: 'v8', include: ['src/**/*.ts'],
      reporter: ['text', 'html', 'json-summary', 'lcov'],
      reportsDirectory: 'coverage',
    },
  },
});
