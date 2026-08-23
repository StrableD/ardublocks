import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    root: resolve(import.meta.dirname),
    test: {
        environment: 'jsdom',
        include: [resolve(import.meta.dirname, 'tests/**/*.test.ts')],
        setupFiles: [resolve(import.meta.dirname, 'vitest-setup.ts')]
    }
});
