import { Server } from '@/features/link/backend/Server';
import { ExtensionCatalogEntry } from '../manifest';
import { FileSystemExtensionCatalog } from './FileSystemExtensionCatalog';
import { ExtensionApi } from '../api';
import { Handler } from '@/features/link/backend/handler';
import { readFile } from 'fs/promises';
import { resolve } from 'path';

const SHARED_BLOCKLY_SHIM = resolve(process.cwd(), 'src', 'platform', 'frontend', 'blocks', 'blocklyRuntime.js');

export class ExtensionServer extends Server<typeof ExtensionApi> {
    private extensionCatalog = FileSystemExtensionCatalog.getInstance();

    constructor(handler: Handler) {
        super(ExtensionApi, handler);
        this.setupHandlers({
            list: async () => await this.getLoadedExtensions(),
            reload: async () => await this.reloadExtensions(),
            bundle: async ({ id }) => await this.getExtensionBundle(id)
        });
    }

    /**
     * Gets a list of all loaded extensions.
     * @returns A {@link Promise} that resolves to an array of extension metadata for all loaded extensions.
     */
    private async getLoadedExtensions(): Promise<ExtensionCatalogEntry[]> {
        return this.extensionCatalog.listExtensions();
    }

    /**
     * Reloads the extension catalog, causing it to re-scan for extensions and update the list of loaded extensions.
     * This is useful for refreshing the extension list after adding, removing, or modifying extensions in the filesystem.
     * @returns A {@link Promise} that resolves when the reload process is complete.
     */
    private async reloadExtensions(): Promise<void> {
        await this.extensionCatalog.reloadExtensions();
    }

    /**
     * Gets the bundled extension module code for a specific extension ID.
     * The bundle should be pre-built by webpack and located at dist/backend/extensions/<origin>/<id>/index.js
     * @param id The extension ID to load
     * @returns The bundled extension module code as a string
     * @throws An error if the extension is not found or the bundle file does not exist
     */
    private async getExtensionBundle(id: string) {
        const extension = await this.extensionCatalog.getExtensionById(id);
        if (!extension) {
            throw new Error(`Extension not found: ${id}`);
        }

        // Bundle should be pre-built by webpack and located at:
        // dist/backend/extensions/<origin>/<id>/index.js
        const bundlePath = resolve(process.cwd(), 'dist', 'backend', 'extensions', extension.origin, extension.manifest.id, 'index.js');

        try {
            const bundleCode = await readFile(bundlePath, 'utf-8');
            return bundleCode;
        } catch (error) {
            // If pre-built bundle is not available, attempt to build on-demand from source
            // to support third-party extensions located outside the repository.
            const candidates = [resolve(extension.rootPath, 'index.js'), resolve(extension.rootPath, 'index.ts'), resolve(extension.rootPath, 'dist', 'index.js')];

            for (const candidate of candidates) {
                try {
                    await readFile(candidate, 'utf-8');
                    // Use esbuild programmatic API to bundle the extension for browser consumption
                    try {
                        const esbuild = await import(/* webpackIgnore: true */ 'esbuild');
                        const buildResult = await esbuild.build({
                            entryPoints: [candidate],
                            bundle: true,
                            platform: 'browser',
                            format: 'esm',
                            write: false,
                            sourcemap: false,
                            loader: { '.ts': 'ts', '.js': 'js' },
                            plugins: [
                                {
                                    name: 'shared-blockly-runtime',
                                    setup(build) {
                                        // DISCUSSION: this option keeps Blockly on a single browser-loaded global.
                                        // If we switch to the other option later, this can become a host-provided API injection
                                        // instead of a direct runtime shim.
                                        build.onResolve({ filter: /^blockly(?:\/.*)?$/ }, () => ({ path: SHARED_BLOCKLY_SHIM }));
                                    }
                                }
                            ]
                        });

                        if (buildResult && buildResult.outputFiles && buildResult.outputFiles.length > 0) {
                            return buildResult.outputFiles[0].text;
                        }
                    } catch (esError) {
                        // fallthrough to next candidate
                        continue;
                    }
                } catch (_candidateErr) {
                    // file doesn't exist, continue
                    continue;
                }
            }

            throw new Error(
                `Failed to load extension bundle: ${id}\nExpected at: ${bundlePath}\n${error instanceof Error ? error.message : String(error)} (and on-demand bundling failed)`
            );
        }
    }
}
