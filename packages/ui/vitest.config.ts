import { resolve } from 'path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    root: resolve(import.meta.dirname),
    resolve: {
        alias: {
            $lib: resolve(import.meta.dirname, 'src/lib'),
            $app: resolve(import.meta.dirname, '.svelte-kit/ambient.d.ts')
        }
    },
    plugins: [
        svelte({
            configFile: resolve(import.meta.dirname, 'svelte.config.js'),
            compilerOptions: {
                dev: true
            }
        }),
        svelteTesting()
    ],
    test: {
        environment: 'jsdom',
        include: ['src/**/*.{test,spec}.{js,ts}'],
        setupFiles: ['./vitest-setup.ts'],
    }
});



