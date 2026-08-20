import { type Handler, Server } from '@ardublocks/link/backend/api';
import { logger } from '@ardublocks/logging/backend';
import { ExtensionApi } from '../api';
import { ExtensionBackendOrchestrator } from './orchestrator';

/**
 * Server implementation for extension management and bundling endpoints.
 * Handles listing registered extensions, reloading catalogs from disk, and serving compiled extension bundles.
 */
export class ExtensionServer extends Server<typeof ExtensionApi> {
    private orchestrator: ExtensionBackendOrchestrator;

    /**
     * Initializes the ExtensionServer with the given transport handler and sets up route handlers.
     *
     * @param handler - Transport handler implementation to bind routes to.
     */
    constructor(handler: Handler) {
        super(ExtensionApi, handler);
        this.orchestrator = new ExtensionBackendOrchestrator();
        this.setupHandlers({
            list: async () => { throw new Error('Deprecated: list is now handled by the Wails Go backend natively.'); },
            reload: async () => { throw new Error('Deprecated: reload is now handled by the Wails Go backend natively.'); },
            bundle: async ({ id }) => await this.getExtensionBundle(id),
            install: async (payload) => await this.install(payload),
            uninstall: async (payload) => await this.uninstall(payload)
        });
    }

    /**
     * Gets a list of all loaded extensions.
     * @returns A {@link Promise} that resolves to an array of extension metadata for all loaded extensions.
     */
    private async getLoadedExtensions() {
        await this.orchestrator.init();
        const extensions = this.orchestrator.listRegisteredCatalogExtensions();
        logger.info(`Found ${extensions.length} registered catalog extensions`);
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
        await this.orchestrator.init();
        await this.orchestrator.processExtensions();
    }

    /**
     * Gets the bundled extension module code for a specific extension ID.
     * The bundle is the already processed extension module code that can be imported by the browser.
     * @param id - The extension ID to load
     * @returns The bundled extension module source as a string
     * @throws An error if the extension is not found or the bundle file does not exist
     */
    private async getExtensionBundle(id: string) {
        await this.orchestrator.init();
        const extensionBundle = await this.orchestrator.getLoadedExtensionBundleById(id);
        if (!extensionBundle) {
            throw new Error(`Extension not found: ${id}`);
        }
        return extensionBundle;
    }

    /**
     * Installs an extension from a specified source payload.
     * @param payload - Object containing the source string and type of the extension source.
     */
    public async install(payload: { source: string; type: 'local' | 'zip' | 'git' }) {
        await this.orchestrator.installExtension(payload);
    }

    /**
     * Uninstalls an extension based on the provided payload containing its ID.
     * @param payload - Object containing the ID of the extension to uninstall.
     */
    public async uninstall(payload: { id: string }) {
        await this.orchestrator.uninstallExtension(payload.id);
    }
}
