import { defineConfig } from 'vitest/config';
import { resolve } from 'path';
import sharedConfig from './vitest.shared.ts';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';

export default defineConfig({
    ...sharedConfig,
    test: {
        ...sharedConfig.test,
        projects: [
            {
                test: {
                    name: 'unit',
                    globals: true,
                    environment: 'jsdom',
                    include: ['packages/**/*.unit.test.ts', 'extensions/**/*.test.ts', 'tests/unit/**/*.test.ts'],
                    setupFiles: [
                        'packages/ui/vitest-setup.ts'
                    ],
                    server: {
                        deps: {
                            inline: [/svelte/, /paneforge/, /bits-ui/, /mode-watcher/, /@lucide/, /runed/, /blockly/]
                        }
                    }
                },
                resolve: {
                    alias: {
                        $lib: resolve(import.meta.dirname, 'packages/ui/src/lib'),
                        $app: resolve(import.meta.dirname, 'packages/ui/.svelte-kit/ambient.d.ts'),
                        '@wailsio/runtime': resolve(import.meta.dirname, 'node_modules/@wailsio/runtime/dist/index.js'),
                        '@tests': resolve(import.meta.dirname, 'tests'),
                        '@/extensions': resolve(import.meta.dirname, 'extensions'),
                        '@extensions': resolve(import.meta.dirname, 'extensions')
                    }
                },
                plugins: [
                    svelte({
                        configFile: resolve(import.meta.dirname, 'packages/ui/svelte.config.js'),
                        compilerOptions: { dev: true }
                    }),
                    svelteTesting()
                ]
            },
            {
                test: {
                    name: 'integration',
                    environment: 'jsdom',
                    include: ['tests/integration/**/*.integration.test.ts', 'packages/**/*.integration.test.ts'],
                    setupFiles: ['packages/ui/vitest-integration-setup.ts'],
                    server: {
                        deps: {
                            inline: [/svelte/, /paneforge/, /bits-ui/, /mode-watcher/, /@lucide/, /runed/, /blockly/]
                        }
                    }
                },
                resolve: {
                    alias: [
                        { find: 'blockly', replacement: resolve(import.meta.dirname, 'node_modules/blockly') },
                        { find: '@wailsio/runtime', replacement: resolve(import.meta.dirname, 'node_modules/@wailsio/runtime/dist/index.js') },
                        { find: /^\.\.\/\.\.\/\.\.\/packages\/(.*)/, replacement: resolve(import.meta.dirname, 'packages/$1') }
                    ]
                },
                plugins: [
                    svelte({
                        configFile: resolve(import.meta.dirname, 'packages/ui/svelte.config.js'),
                        compilerOptions: { dev: true }
                    }),
                    svelteTesting()
                ]
            }
        ]
    }
});
