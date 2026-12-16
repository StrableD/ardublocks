import { afterEach, vi } from 'vitest';
import '@testing-library/svelte';

afterEach(async () => {
    // Wait for bits-ui internal timeouts to clear before jsdom teardown
    await new Promise(r => setTimeout(r, 100));
});

// Suppress repetitive warnings during test lifecycle (Blockly overwrite & bits-ui dialog unmount derived_inert)
// biome-ignore lint/suspicious/noConsole: Suppress repetitive test warning noise
const originalWarn = console.warn;
console.warn = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && (args[0].includes('overwrites previous definition') || args[0].includes('derived_inert'))) {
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
        Nullable: (fn: (v: unknown) => unknown) => (val: unknown) => (val ? fn(val) : null),
        Array: (fn: (v: unknown) => unknown) => (val: unknown) => (Array.isArray(val) ? val.map(fn) : []),
        Map: (_k: unknown, _v: unknown) => (val: unknown) => (val ? val : {}),
        Any: (val: unknown) => val
    }
}));

import { setupTestEnvironment } from './src/test/setup';

if (typeof window !== 'undefined') {
    setupTestEnvironment();
}
