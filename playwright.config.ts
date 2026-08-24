import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30 * 1000,
  expect: {
    timeout: 5000
  },
  fullyParallel: false, // We'll run serially to avoid port/serial conflicts
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1, // Wails apps shouldn't be spawned in parallel if they bind to the same ports
  reporter: 'html',
  use: {
    actionTimeout: 0,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'web',
      use: {
        ...devices['Desktop Chrome'],
        // For the web target, we point to the dev server that the 'task run:web' spawns
        baseURL: 'http://localhost:8080',
      },
    },
    // We could add a desktop project here using electron/wails natively,
    // but typically Wails E2E is easiest against the Web dev server for standard UI logic,
    // and using Playwright's electron launcher for the desktop binary if needed.
  ],
  webServer: {
    command: 'npm run build --workspace @ardublocks/ui && cd apps/web && go run -tags server .',
    port: 8080,
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
