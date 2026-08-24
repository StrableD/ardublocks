import { vi, afterEach } from 'vitest';
import '@testing-library/svelte';
import { setupTestEnvironment } from './src/test/setup';

afterEach(async () => {
    // Wait for bits-ui internal timeouts to clear before jsdom teardown
    await new Promise(r => setTimeout(r, 100));
});

if (typeof window !== 'undefined') {
    setupTestEnvironment();
}
