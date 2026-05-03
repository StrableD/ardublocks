import { Server } from '@/features/link/backend/Server';
import { CatalogExtension } from '../manifest';
import { FileSystemExtensionCatalog } from './FileSystemExtensionCatalog';
import { ExtensionApi } from '../api';
import { Handler } from '@/features/link/backend/handler';

export class ExtensionServer extends Server<typeof ExtensionApi> {
    private extensionCatalog = FileSystemExtensionCatalog.getInstance();

    constructor(handler: Handler) {
        super(ExtensionApi, handler);
        this.setupHandlers({
            list: async () => {
                return this.getLoadedExtensions();
            },
            reload: async () => {
                await this.reloadExtensions();
            }
        });
    }

    /**
     * Gets a list of all loaded extensions.
     * @returns A {@link Promise} that resolves to an array of extension metadata for all loaded extensions.
     */
    private async getLoadedExtensions(): Promise<CatalogExtension[]> {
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
}
