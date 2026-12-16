import { join, resolve } from 'node:path';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import wails from '@wailsio/runtime/plugins/vite';
import { defineConfig, normalizePath } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';

const rootDir = resolve(import.meta.dirname, '../../');

export default defineConfig({
    plugins: [
        viteStaticCopy({
            targets: [
                {
                    src: normalizePath(join(rootDir, 'node_modules', 'blockly', 'media', '*')),
                    dest: 'media',
                    rename: { stripBase: true }
                }
            ]
        }),
        sveltekit({
            compilerOptions: {
                // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
                runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
            },
            adapter: adapter({
                pages: 'build',
                assets: 'build',
                fallback: 'index.html',
                strict: false
            }),
            paths: {
                relative: true
            }
        }),
        wails('../../apps/ardublocks/frontend/bindings')
    ],
    resolve: {
        alias: {
            blockly: resolve(rootDir, 'node_modules', 'blockly')
        },
        dedupe: ['blockly']
    },
    server: {
        port: 5200,
        proxy: {
            '/api': {
                target: 'http://127.0.0.1:8080',
                changeOrigin: true
            }
        }
    }
});
