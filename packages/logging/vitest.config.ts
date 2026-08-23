import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    root: resolve(import.meta.dirname),
    test: {
        environment: 'jsdom',
        include: [resolve(import.meta.dirname, 'tests/**/*.{test,spec}.{js,ts}')]
    }
});
