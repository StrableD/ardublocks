import { afterEach } from 'vitest';

// Pre-empt @wailsio/runtime desktop detection in JSDOM
if (typeof window !== 'undefined') {
    const win = window as unknown as { chrome?: { webview?: { postMessage: () => void } } };
    win.chrome = win.chrome || { webview: { postMessage: () => {} } };
}

// Suppress repetitive warnings during test lifecycle (Blockly overwrite & bits-ui dialog unmount derived_inert)
// biome-ignore lint/suspicious/noConsole: Suppress repetitive test warning noise
const originalWarn = console.warn;
console.warn = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && (args[0].includes('overwrites previous definition') || args[0].includes('derived_inert'))) {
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
