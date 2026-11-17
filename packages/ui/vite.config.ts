import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { join, resolve } from 'path';
import { defineConfig, normalizePath } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import wails from '@wailsio/runtime/plugins/vite';

const rootDir = resolve(import.meta.dirname, "../../");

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
        tailwindcss(),
        sveltekit(),
        wails('../../apps/ardublocks/frontend/bindings'),
        {
            name: 'wails-custom-js-fallback',
            configureServer(server) {
                server.middlewares.use((req, res, next) => {
                    if (req.url && (req.url === '/custom.js' || req.url.endsWith('/custom.js'))) {
                        res.setHeader('Content-Type', 'application/javascript');
                        res.end('// custom.js placeholder\n');
                        return;
                    }
                    next();
                });
            }
        }
    ],
    server: {
        proxy: {
            '/api': {
                target: 'http://127.0.0.1:8080',
                changeOrigin: true,
                configure: (proxy) => {
                    proxy.on('error', (_err, _req, res) => {
                        if ('headersSent' in res && !res.headersSent && 'writeHead' in res) {
                            res.writeHead(502, { 'Content-Type': 'application/json' });
                        }
                        if ('end' in res) {
                            res.end(JSON.stringify({ error: 'Backend unreachable' }));
                        }
                    });
                }
            }
        }
    },
    resolve: {
        alias: {
            blockly: resolve(rootDir, 'node_modules', 'blockly')
        },
        dedupe: [
            'blockly',
            'codemirror',
            '@codemirror/state',
            '@codemirror/view',
            '@codemirror/language',
            '@codemirror/theme-one-dark',
            '@codemirror/lang-cpp'
        ]
    },
    optimizeDeps: {
        include: [
            'blockly',
            'svelte-codemirror-editor',
            'codemirror',
            '@codemirror/state',
            '@codemirror/view',
            '@codemirror/language',
            '@codemirror/theme-one-dark',
            '@codemirror/lang-cpp',
            'bits-ui',
            '@lucide/svelte',
            'paneforge',
            'mode-watcher',
            'runed'
        ]
    },
    build: {
        chunkSizeWarningLimit: 1200
    }
});
