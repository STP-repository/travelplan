import { defineConfig } from '@playwright/test';

const port=process.env.DH_TEST_PORT ?? '3401';
const baseURL='http://127.0.0.1:'+port;

export default defineConfig({
  testDir: './test',
  testMatch: '*.spec.mjs',
  use: {
    baseURL,
    channel: 'msedge',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node server.mjs',
    env: { PORT:port, TRIP_DB:':memory:' },
    url: baseURL+'/',
    reuseExistingServer: false,
  },
});
