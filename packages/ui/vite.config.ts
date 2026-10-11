import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { join, resolve } from 'path';
import { defineConfig } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import wails from '@wailsio/runtime/plugins/vite';

const rootDir = resolve(import.meta.dirname, "../../");

export default defineConfig({
    plugins: [
        viteStaticCopy({
            targets: [
                {
                    src: join(rootDir, 'node_modules', 'blockly', 'media', '*'),
                    dest: 'media',
                    rename: { stripBase: true }
                }
            ]
        }),
        tailwindcss(),
        sveltekit(),
        wails('../../apps/ardublocks/frontend/bindings')
    ],
    optimizeDeps: {
        exclude: ['svelte-codemirror-editor', 'codemirror', '@codemirror/lang-cpp']
    }
});
