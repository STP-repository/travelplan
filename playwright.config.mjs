import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './test',
  testMatch: '*.spec.mjs',
  use: {
    baseURL: 'http://127.0.0.1:3401',
    channel: 'msedge',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node server.mjs',
    env: { PORT:'3401', TRIP_DB:':memory:' },
    url: 'http://127.0.0.1:3401/',
    reuseExistingServer: false,
  },
});
