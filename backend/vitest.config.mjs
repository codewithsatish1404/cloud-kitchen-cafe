import { defineConfig } from 'vitest/config';

const testSecrets = {
  JWT_ACCESS_SECRET: 'integration-access-secret-key-32ch',
  JWT_REFRESH_SECRET: 'integration-refresh-secret-key-32ch',
  ADMIN_EMAIL: 'it-admin@cafe.test',
  ADMIN_PASSWORD: 'ItAdminPass1!',
  CLIENT_URL: 'http://localhost:4200',
  MONGODB_DB: 'ck_integration',
};

export default defineConfig({
  test: {
    env: testSecrets,
    projects: [
      {
        test: {
          name: 'unit',
          environment: 'node',
          include: ['tests/**/*.test.ts'],
          exclude: ['tests/integration/**'],
          restoreMocks: true,
          clearMocks: true,
          sequence: { groupOrder: 0 },
        },
      },
      {
        test: {
          name: 'integration',
          environment: 'node',
          include: ['tests/integration/**/*.test.ts'],
          testTimeout: 30000,
          hookTimeout: 120000,
          fileParallelism: false,
          isolate: false,
          sequence: { groupOrder: 1 },
          maxWorkers: 1,
        },
      },
    ],
  },
});
