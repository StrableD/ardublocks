import { describe, it, expect } from 'vitest';
import { createTestEnvironment } from '../harness';

describe('E2E Test Suite Integrity & Environment Sanity', () => {
    it('should initialize and reset test environment cleanly', () => {
        const env = createTestEnvironment();
        expect(env.bridge).toBeDefined();
        expect(env.arduinoCLI).toBeDefined();
        expect(env.deviceCatalog).toBeDefined();
        expect(env.extensionServer).toBeDefined();
        expect(env.workspace).toBeDefined();
        env.reset();
    });
});
