import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: process.env.E2E_SPEC ? '.' : './e2e',
  testIgnore: process.env.E2E_WORKER_CACHE === '1' || process.env.E2E_VERCEL_CACHE === '1' ? [] : ['**/cache.spec.ts'],
  workers: 1,
  fullyParallel: false,
  timeout: 45_000,
  use: { baseURL: process.env.E2E_BASE_URL, browserName: 'chromium', trace: 'retain-on-failure' },
  reporter: 'list',
});
