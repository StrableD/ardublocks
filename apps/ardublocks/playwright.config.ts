import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './e2e',
    timeout: 30 * 1000,
    expect: {
        timeout: 5000
    },
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
    reporter: 'html',
    use: {
        actionTimeout: 0,
        trace: 'on-first-retry'
    },
    projects: [
        {
            name: 'web',
            use: {
                ...devices['Desktop Chrome'],
                baseURL: 'http://localhost:8080',
                extraHTTPHeaders: {
                    'X-Ardublocks-Token': 'e2e-test-token'
                }
            }
        }
    ],
    webServer: {
        command: process.env.PLAYWRIGHT_SKIP_BUILD
            ? 'go run -tags server ./apps/ardublocks'
            : 'go run scripts/bundle.go && npm run build --workspace @ardublocks/ui && go run -tags server ./apps/ardublocks',
        cwd: resolve(import.meta.dirname, '../..'),
        port: 8080,
        reuseExistingServer: !process.env.CI,
        timeout: 120 * 1000,
        env: {
            ARDUBLOCKS_SERVER_TOKEN: 'e2e-test-token'
        }
    }
});
