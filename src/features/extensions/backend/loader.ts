import type { CatalogExtension } from '@/features/extensions/manifest';
import { ExtensionRegistry } from '@/features/extensions/backend/registry';
import { logger } from '@/features/logging/backend';
import { ExtensionError } from '../errors';
import { Extension } from '../sdk';
import { validateExtensionModule } from './validation';
import { resolve } from 'path';

function unwrapExtensionModule(module: unknown): Extension {
    let candidate = module as Record<string, unknown> | undefined;

    while (candidate && typeof candidate === 'object' && candidate.default && typeof candidate.default === 'object') {
        candidate = candidate.default as Record<string, unknown>;
    }

    return candidate as unknown as Extension;
}

/**
 * Bundles, dynamically loads, validates, and registers a single catalog extension.
 *
 * @param registry - The target {@link ExtensionRegistry} to register the loaded extension into.
 * @param extension - The {@link CatalogExtension} metadata describing the extension.
 * @returns A promise that resolves when the extension is built, loaded, and registered.
 * @throws {@link ExtensionError} if validation fails or building errors out.
 */
export async function loadExtension(registry: ExtensionRegistry, extension: CatalogExtension) {
    const entryPoint = resolve(extension.rootPath, extension.manifest.entry);
    const outputPath = resolve(extension.rootPath, 'dist', 'index.js');
    try {
        const { build } = await import(/* webpackIgnore: true */ 'esbuild');
        const result = await build({
            entryPoints: [entryPoint],
            bundle: true,
            platform: 'browser',
            format: 'esm',
            loader: { '.ts': 'ts', '.js': 'js' },
            outfile: outputPath,
            write: true,
            minify: process.env.NODE_ENV === 'production',
            sourcemap: process.env.NODE_ENV !== 'production'
        });
        const module = await import(/* webpackIgnore: true */ result.outputFiles?.[0].path ?? outputPath);
        const extensionModule = unwrapExtensionModule(module);
        logger.debug(`Loaded extension module for ${extension.manifest.id} from ${entryPoint} with exports: ${Object.keys(extensionModule).join(', ')}`);
        validateExtensionModule(extensionModule, extension.manifest);
        const registeredExtension = {
            ...extension,
            activate: extensionModule.activate,
            deactivate: extensionModule.deactivate,
            contributes: extensionModule.contributes
        };
        registry.register(registeredExtension);
    } catch (error) {
        logger.error('During the loading of the extensions a error happened', error);
        if (error instanceof ExtensionError) {
            throw error;
        }
    }
}
