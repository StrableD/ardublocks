import * as Blockly from 'blockly/core';
import type { WorkspaceSvg } from 'blockly/core';
import { defineBlocks } from '@/platform/frontend/blocks/blocks';
import { registerToolbox } from '@/platform/frontend/blocks/toolbox';
import { ExtensionFrontendState } from './state';

export type FrontendExtensionModule = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    blocks?: Record<string, any>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    toolbox?: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    generator?: Record<string, any>;
    activate?: (workspace: WorkspaceSvg) => void | Promise<void>;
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
 * Normalizes a dynamically imported module so we can consume either named exports or a default export.
 */
export function resolveFrontendExtensionModule(imported: unknown): FrontendExtensionModule {
    if (imported && typeof imported === 'object') {
        const moduleNamespace = imported as FrontendExtensionModule & { default?: FrontendExtensionModule };
        return moduleNamespace.default ?? moduleNamespace;
    }

    return {};
}

/**
 * Ensures the module runs block, toolbox, and callback registration after activation.
 */
export function attachDefineBlocksToActivate(module: FrontendExtensionModule): FrontendExtensionModule {
    const originalActivate = module.activate;
    return {
        ...module,
        activate: async (workspace: WorkspaceSvg) => {
            if (typeof originalActivate === 'function') {
                await originalActivate.call(module, workspace);
            }

            const activeLanguage = ExtensionFrontendState.getInstance().getActiveLanguage();
            defineBlocks(activeLanguage);
            if (workspace) {
                registerToolbox(workspace, activeLanguage);
            }
        }
    };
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
            // The extension bundles are ES modules with named exports from the index entrypoint.
            const imported = await import(/* webpackIgnore: true */ blobUrl as any);
            const module = attachDefineBlocksToActivate(resolveFrontendExtensionModule(imported));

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

