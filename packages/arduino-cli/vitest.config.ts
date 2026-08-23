import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    root: resolve(import.meta.dirname),
    test: {
        environment: 'node',
        include: [resolve(import.meta.dirname, 'tests/**/*.test.ts')]
    }
});
