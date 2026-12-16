import { defineConfig, devices } from '@playwright/test';

// Port 3000 is the pipeline default, but it is not always free on a build host —
// reading it from PORT lets a run be moved without editing this file.
const port = Number(process.env.PORT ?? 3000);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: { baseURL, trace: 'off' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm dev --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Tests always exercise the simulated path; they never send real mail.
    env: { MS_TENANT_ID: '', MS_CLIENT_ID: '', MS_CLIENT_SECRET: '', MS_SENDER: '' },
  },
});
