import type { CatalogExtension } from '@/features/extensions/manifest';
import { ExtensionRegistry, type RegisteredExtension } from '@/features/extensions/registry';

/**
 * Loads catalog extensions into the extension registry.
 */
export function loadExtension(extension: CatalogExtension): RegisteredExtension {
    const runtimeExtension: RegisteredExtension = {
        manifest: extension.manifest,
        activate: async () => undefined,
        deactivate: async () => undefined
    };

    ExtensionRegistry.getInstance().register(runtimeExtension);
    return runtimeExtension;
}