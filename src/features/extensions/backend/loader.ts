import type { CatalogExtension } from '@/features/extensions/manifest';
import { ExtensionRegistry } from '@/features/extensions/backend/registry';
import logger from '@/features/logging';
import { ExtensionError } from '../errors';
import { Extension } from '../sdk';
import { validateExtensionModule } from './validation';

/**
 * Loads catalog extensions into the extension registry.
 */
export async function loadExtension(registry: ExtensionRegistry, extension: CatalogExtension) {
    const entryPoint = extension.manifest.entry;
    try {
        const module = await import(entryPoint);
        const extensionModule = (module as Extension & { default?: Extension }).default ?? (module as Extension);
        validateExtensionModule(extensionModule, extension.manifest);
        const registeredExtension = {
            ...extension,
            activate: extensionModule.activate,
            deactivate: extensionModule.deactivate,
            contributes: extensionModule.contributes
        }
        registry.register(registeredExtension)
    } catch (error) {
        logger.error(
            'During the loading of the extensions a error happened',
            error
        )
        if (error instanceof ExtensionError) {
            throw error;
        }
    }
}