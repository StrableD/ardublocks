import { vi, afterEach } from 'vitest';

// Pre-empt @wailsio/runtime desktop detection in JSDOM
if (typeof window !== 'undefined') {
    (window as any).chrome = (window as any).chrome || { webview: { postMessage: () => {} } };
}

// Suppress repetitive Blockly block overwrite warnings during test extension activation
const originalWarn = console.warn;
console.warn = (...args: any[]) => {
    if (typeof args[0] === 'string' && args[0].includes('overwrites previous definition')) {
        return;
    }
    originalWarn(...args);
};

import '@testing-library/svelte';
import { setupTestEnvironment } from './src/test/setup';

afterEach(async () => {
    // Wait for bits-ui internal timeouts to clear before jsdom teardown
    await new Promise(r => setTimeout(r, 100));
});

if (typeof window !== 'undefined') {
    setupTestEnvironment();
}
