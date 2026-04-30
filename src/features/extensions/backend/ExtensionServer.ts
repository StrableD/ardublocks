import { CatalogExtension } from '../manifest';
import { FileSystemExtensionCatalog } from './FileSystemExtensionCatalog';

export class ExtensionServer {
    private static instance: ExtensionServer | null = null;
    private extensionCatalog = FileSystemExtensionCatalog.getInstance();

    private constructor() {}

    static getInstance(): ExtensionServer {
        if (!ExtensionServer.instance) {
            ExtensionServer.instance = new ExtensionServer();
        }
        return ExtensionServer.instance;
    }

    /**
     * Gets a list of all loaded extensions.
     * @returns A {@link Promise} that resolves to an array of extension metadata for all loaded extensions.
     */
    async getLoadedExtensions(): Promise<CatalogExtension[]> {
        return this.extensionCatalog.listExtensions();
    }

    /**
     * Reloads the extension catalog, causing it to re-scan for extensions and update the list of loaded extensions.
     * This is useful for refreshing the extension list after adding, removing, or modifying extensions in the filesystem.
     * @returns A {@link Promise} that resolves when the reload process is complete.
     */
    async reloadExtensions(): Promise<void> {
        await this.extensionCatalog.reloadExtensions();
    }
}
