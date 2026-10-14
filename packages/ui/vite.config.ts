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
        wails('../../apps/ardublocks/frontend/bindings'),
        {
            name: 'wails-custom-js-and-project-api',
            configureServer(server) {
                server.middlewares.use((req, res, next) => {
                    if (req.url && (req.url === '/custom.js' || req.url.endsWith('/custom.js'))) {
                        res.setHeader('Content-Type', 'application/javascript');
                        res.end('// custom.js placeholder\n');
                        return;
                    }
                    if (req.url === '/api/project/save' && req.method === 'POST') {
                        let body = '';
                        req.on('data', (chunk: any) => { body += chunk; });
                        req.on('end', async () => {
                            try {
                                const { path: filePath, content } = JSON.parse(body);
                                const fs = await import('fs');
                                const path = await import('path');
                                fs.mkdirSync(path.dirname(filePath), { recursive: true });
                                fs.writeFileSync(filePath, content, 'utf8');
                                res.statusCode = 200;
                                res.end();
                            } catch (err: any) {
                                res.statusCode = 500;
                                res.end(err?.message || String(err));
                            }
                        });
                        return;
                    }
                    if (req.url === '/api/project/read' && req.method === 'POST') {
                        let body = '';
                        req.on('data', (chunk: any) => { body += chunk; });
                        req.on('end', async () => {
                            try {
                                const { path: filePath } = JSON.parse(body);
                                const fs = await import('fs');
                                const content = fs.readFileSync(filePath, 'utf8');
                                res.setHeader('Content-Type', 'application/json');
                                res.statusCode = 200;
                                res.end(JSON.stringify({ content }));
                            } catch (err: any) {
                                res.statusCode = 500;
                                res.end(err?.message || String(err));
                            }
                        });
                        return;
                    }
                    next();
                });
            }
        }
    ],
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
            '@codemirror/lang-cpp'
        ]
    }
});
