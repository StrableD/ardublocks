import type { CatalogExtension } from '../manifest';

export type FrontendExtensionModule = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    blocks?: Record<string, any>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    toolbox?: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    generator?: Record<string, any>;
    activate?: () => void | Promise<void>;
    deactivate?: () => void | Promise<void>;
};

/**
 * Metadata for a loaded extension module, including the blob URL for cleanup.
 */
export type LoadedExtensionModule = {
    module: FrontendExtensionModule;
    blobUrl: string;
};

/**
 * Fetches the bundled extension module code from the backend API.
 * The backend serves pre-built extension bundles via GET /api/extension/:id/bundle
 */
async function fetchExtensionBundleFromBackend(extensionId: string): Promise<string> {
    const response = await fetch(`/api/extension/${extensionId}/bundle`);
    if (!response.ok) {
        throw new Error(`Failed to fetch extension bundle: ${extensionId} (${response.statusText})`);
    }
    return response.text();
}


/**
 * Injects bundled code and returns the loaded extension module.
 */
export async function loadFrontendExtensionModuleFromCode(bundleCode: string): Promise<LoadedExtensionModule | null> {
    try {
        // Create a Blob from the bundle code and generate a blob URL
        const blob = new Blob([bundleCode], { type: 'application/javascript' });
        const blobUrl = URL.createObjectURL(blob);

        try {
            // Dynamically import the module using the blob URL
            // The extension bundles are ES modules with a default export
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const imported = await import(blobUrl as any);
            const module = imported.default as FrontendExtensionModule;

            return { module, blobUrl };
        } catch (error) {
            // If import fails, clean up the blob URL
            URL.revokeObjectURL(blobUrl);
            throw error;
        }
    } catch (error) {
        console.error('Failed to load extension module from code', error);
        return null;
    }
}

/**
 * Unloads an extension module and cleans up resources.
 * 
 * @param loaded The loaded extension module with blob URL
 */
export function unloadFrontendExtensionModule(loaded: LoadedExtensionModule): void {
    try {
        URL.revokeObjectURL(loaded.blobUrl);
    } catch (error) {
        console.warn('Failed to revoke blob URL for extension', error);
    }
}

/**
 * Dynamically loads the frontend module for a discovered extension from the backend API.
 * Uses Blob URLs and dynamic import() for proper module isolation and lifecycle management.
 */
export async function loadFrontendExtensionModule(extension: CatalogExtension): Promise<LoadedExtensionModule | null> {
    const extensionId = extension.manifest.id;

    try {
        // Fetch the bundled extension code from the backend API
        const bundleCode = await fetchExtensionBundleFromBackend(extensionId);
        
        // Load the module from the code
        const loaded = await loadFrontendExtensionModuleFromCode(bundleCode);
        return loaded;
    } catch (error) {
        console.error(`Failed to load extension module: ${extensionId}`, error);
        return null;
    }
}
