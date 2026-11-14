import { defineConfig } from 'vitest/config';
import { resolve } from 'path';
import sharedConfig from './vitest.shared.ts';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';

const sveltePlugins = [
    svelte({
        configFile: resolve(import.meta.dirname, 'packages/ui/svelte.config.js'),
        compilerOptions: { dev: true }
    }),
    svelteTesting()
];

const inlineDeps = [/svelte/, /paneforge/, /bits-ui/, /mode-watcher/, /@lucide/, /runed/, /blockly/];

const standardAliases = {
    $lib: resolve(import.meta.dirname, 'packages/ui/src/lib'),
    $app: resolve(import.meta.dirname, 'packages/ui/.svelte-kit/ambient.d.ts'),
    '@wailsio/runtime': resolve(import.meta.dirname, 'node_modules/@wailsio/runtime/dist/index.js'),
    '@tests': resolve(import.meta.dirname, 'tests'),
    '@/extensions': resolve(import.meta.dirname, 'extensions'),
    '@extensions': resolve(import.meta.dirname, 'extensions')
};

export default defineConfig({
    ...sharedConfig,
    test: {
        ...sharedConfig.test,
        projects: [
            {
                test: {
                    name: 'app-unit',
                    globals: true,
                    environment: 'jsdom',
                    include: ['packages/**/*.unit.test.ts', 'apps/**/*.unit.test.ts'],
                    setupFiles: [
                        'packages/ui/vitest-setup.ts'
                    ],
                    server: {
                        deps: {
                            inline: inlineDeps
                        }
                    }
                },
                resolve: {
                    alias: standardAliases
                },
                plugins: sveltePlugins
            },
            {
                test: {
                    name: 'app-integration',
                    environment: 'jsdom',
                    include: [
                        'packages/**/*.integration.test.ts',
                        'tests/integration/frontend/**/*.integration.test.ts',
                        'tests/integration/ipc_services.integration.test.ts'
                    ],
                    setupFiles: ['packages/ui/vitest-integration-setup.ts'],
                    server: {
                        deps: {
                            inline: inlineDeps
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
                plugins: sveltePlugins
            },
            {
                test: {
                    name: 'extensions',
                    globals: true,
                    environment: 'jsdom',
                    include: [
                        'tests/unit/extensions/**/*.test.ts',
                        'tests/integration/extensions/**/*.test.ts'
                    ],
                    setupFiles: ['packages/ui/vitest-setup.ts'],
                    server: {
                        deps: {
                            inline: inlineDeps
                        }
                    }
                },
                resolve: {
                    alias: standardAliases
                },
                plugins: sveltePlugins
            },
            {
                test: {
                    name: 'devices',
                    environment: 'node',
                    include: ['tests/unit/devices/**/*.test.ts']
                }
            }
        ]
    }
});
