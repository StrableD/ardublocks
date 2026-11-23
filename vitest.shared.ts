import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        globals: true,
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json-summary', 'json', 'html'],
            reportsDirectory: './coverage',
            include: ['packages/**/*.{js,ts}', 'extensions/**/*.{js,ts}'],
            exclude: [
                '**/backend/**',
                '**/*.d.ts',
                '**/tests/**',
                '**/*.test.ts',
                '**/*.spec.ts',
                '**/vitest*.ts',
                '**/node_modules/**',
                '**/.svelte-kit/**',
                '**/build/**',
                '**/dist/**',
                '**/bindings/**',
                '**/paraglide/**',
                '**/src/test/**',
                '**/svelte.config.js',
                '**/*.json',
                '**/src/routes/**',
                '**/src/lib/components/ui/**'
            ]
        }
    }
});
