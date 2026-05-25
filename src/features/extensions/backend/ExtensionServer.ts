import { Server } from '@/features/link/backend/Server';
import { ExtensionApi } from '../api';
import { Handler } from '@/features/link/backend/handler';
import { ExtensionBackendOrchestrator } from './orchestrator';

export class ExtensionServer extends Server<typeof ExtensionApi> {
    private orchestrator: ExtensionBackendOrchestrator;

    constructor(handler: Handler) {
        super(ExtensionApi, handler);
        this.orchestrator = new ExtensionBackendOrchestrator();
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
    private async getLoadedExtensions() {
        const extensions = this.orchestrator.listRegisteredCatalogExtensions();
        return extensions.map(ext => {
            const entry = {
                manifest: ext.manifest,
                origin: ext.origin
            };
            return entry;
        });
    }

    /**
     * Reloads the extension catalog, causing it to re-scan for extensions and update the list of loaded extensions.
     * This is useful for refreshing the extension list after adding, removing, or modifying extensions in the filesystem.
     * @returns A {@link Promise} that resolves when the reload process is complete.
     */
    private async reloadExtensions(): Promise<void> {
        await this.orchestrator.processExtensions();
    }

    /**
     * Gets the bundled extension module code for a specific extension ID.
     * The bundle should be pre-built by webpack and located at dist/backend/extensions/<origin>/<id>/index.js
     * @param id The extension ID to load
     * @returns The bundled extension module code as a string
     * @throws An error if the extension is not found or the bundle file does not exist
     */
    private async getExtensionBundle(id: string) {
        const extension = await this.orchestrator.getLoadedExtensionById(id);
        if (!extension) {
            throw new Error(`Extension not found: ${id}`);
        }

        return JSON.stringify(extension);
    }
}
