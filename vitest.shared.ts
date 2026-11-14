import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        globals: true,
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json', 'html'],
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
                '**/dist/**'
            ]
        }
    }
});
