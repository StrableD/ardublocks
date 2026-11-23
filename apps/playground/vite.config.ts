import { resolve } from 'node:path';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [
        sveltekit({
            compilerOptions: {
                // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
                runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
            },
            adapter: adapter({
                pages: '../../../dist/renderer',
                assets: '../../../dist/renderer',
                fallback: 'index.html',
                strict: false
            }),
            alias: {
                '@': '../../../src'
            },
            paths: {
                relative: true
            }
        })
    ],
    assetsInclude: [resolve('node_modules', 'blockly', 'media', '*')],
    server: {
        port: 5200,
        cors: {
            origin: [/^https?:\/\/(?:(?:[^:]+\.)?localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/, /^https?:\/\/static.blockly.com\/media/]
        }
    }
});
