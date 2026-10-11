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
                    environment: 'jsdom',
                    include: ['packages/**/*.unit.test.ts'],
                    setupFiles: [
                        'packages/ui/vitest-setup.ts'
                    ],
                    server: {
                        deps: {
                            inline: [/svelte/, /paneforge/, /bits-ui/, /mode-watcher/, /@lucide/, /runed/]
                        }
                    }
                },
                resolve: {
                    alias: {
                        $lib: resolve(import.meta.dirname, 'packages/ui/src/lib'),
                        $app: resolve(import.meta.dirname, 'packages/ui/.svelte-kit/ambient.d.ts')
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
                    include: ['tests/integration/**/*.integration.test.ts'],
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
