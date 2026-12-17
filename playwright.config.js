import { defineConfig } from '@playwright/test';
const baseURL = 'http://127.0.0.1:4399';
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: { baseURL, channel: process.env.RELAY_BROWSER || undefined },
  globalSetup: './e2e/setup.js',
});
