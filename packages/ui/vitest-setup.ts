import { vi, afterEach } from 'vitest';
import '@testing-library/svelte';

afterEach(async () => {
    // Wait for bits-ui internal timeouts to clear before jsdom teardown
    await new Promise(r => setTimeout(r, 100));
});

// Suppress repetitive Blockly block overwrite warnings during test extension activation
const originalWarn = console.warn;
console.warn = (...args: any[]) => {
    if (typeof args[0] === 'string' && args[0].includes('overwrites previous definition')) {
        return;
    }
    originalWarn(...args);
};

vi.mock('@wailsio/runtime', () => ({
    Call: {
        ByID: vi.fn().mockResolvedValue([])
    },
    Events: {
        On: vi.fn(),
        Once: vi.fn(),
        Emit: vi.fn(),
        Off: vi.fn()
    },
    CancellablePromise: Promise,
    Create: {
        Nullable: (fn: any) => (val: any) => val ? fn(val) : null,
        Array: (fn: any) => (val: any) => Array.isArray(val) ? val.map(fn) : [],
        Map: (k: any, v: any) => (val: any) => val ? val : {},
        Any: (val: any) => val
    }
}));
import { setupTestEnvironment } from './src/test/setup';


if (typeof window !== 'undefined') {
    setupTestEnvironment();
}
