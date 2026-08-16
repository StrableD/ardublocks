import type { ExtensionRuntime } from '@/features/extensions/frontend';
import type { ExtensionClient } from '@/features/extensions/frontend/ExtensionClient';
import type { WorkspaceController } from './WorkspaceController';
import type { EventBus } from './EventBus';
import type { ArduinoRuntime } from '@/features/arduino-cli/frontend';

/**
 * Controller handling the lifecycle, activation, and installation of custom block extensions.
 */
export class ExtensionController {
    /**
     * Creates an ExtensionController instance.
     * @param runtime - The extension runtime executing extension logic.
     * @param arduinoRuntime - The Arduino runtime for installing library dependencies.
     * @param workspace - The workspace controller to integrate extension blocks.
     * @param eventBus - Event bus for emitting extension state events.
     * @param client - Extension client for downloading/installing new extensions.
     */
    constructor(
        private runtime: ExtensionRuntime,
        private arduinoRuntime: ArduinoRuntime,
        private workspace: WorkspaceController,
        private eventBus: EventBus,
        private client: ExtensionClient
    ) {
        eventBus.on('workspaceOpened', () => {
            this.setup().then(() => {
                if (workspace.current) {
                    runtime.refreshToolbox(workspace.current);
                }
            });
        });

        eventBus.on('workspaceClosing', async () => {
            const activeIds = this.runtime.listActiveExtensions();
            for (const id of activeIds) {
                await this.deactivate(id);
            }
        });
    }

    /**
     * Loads an extension into the runtime without necessarily adding its blocks to the workspace.
     * @param id - The ID of the extension.
     * @param options - Configuration options, e.g., to immediately activate.
     */
    async load(id: string, options?: { activate?: boolean }) {
        if (!this.runtime.isExtensionLoaded(id)) {
            await this.runtime.loadExtension(id);
            this.eventBus.emit('extensionLoaded', id);
        }
        if (options?.activate) {
            await this.activate(id);
        }
    }

    /**
     * Unloads an extension from the runtime and deactivates it.
     * @param id - The ID of the extension.
     */
    async unload(id: string) {
        await this.deactivate(id);
        await this.runtime.unloadExtension(id);
        this.eventBus.emit('extensionUnloaded', id);
    }

    /**
     * Activates a loaded extension, injecting its blocks into the workspace
     * and automatically installing its Arduino library dependencies.
     * @param id - The ID of the extension.
     */
    async activate(id: string) {
        const libraries = await this.getLibraries(id);
        for (const library of libraries) {
            await this.arduinoRuntime.installLibrary(library.name, library.version);
        }
        await this.runtime.activateExtension(id, this.workspace.current);
        this.eventBus.emit('extensionActivated', id);
    }

    /**
     * Deactivates an extension, removing its blocks from the workspace toolbox.
     * @param id - The ID of the extension.
     */
    async deactivate(id: string) {
        await this.runtime.deactivateExtension(id, this.workspace.current);
        this.eventBus.emit('extensionDeactivated', id);
    }

    /**
     * Checks if a given extension is currently active in the workspace.
     */
    isActive(id: string) {
        return this.runtime.isExtensionActive(id);
    }

    /**
     * Retrieves the Arduino library dependencies for a given extension.
     * @param id - The ID of the extension.
     */
    async getLibraries(id: string) {
        const metadata = await this.runtime.getExtensionMetadata(id);
        if (!metadata) {
            throw new Error(`Extension with id ${id} not found`);
        }
        return this.runtime.getLibraries(id);
    }

    /**
     * Lists metadata for all currently known/installed extensions.
     */
    list() {
        return this.runtime.listExtensionMetadata();
    }

    /**
     * Installs a new extension from a given source URL or path.
     * @param source - The installation source.
     */
    async install(source: string) {
        await this.client.install(source);
        if (this.workspace.current) {
            this.runtime.refreshToolbox(this.workspace.current);
        }
    }

    /**
     * Uninstalls an extension completely.
     * @param id - The ID of the extension.
     */
    async uninstall(id: string) {
        await this.client.uninstall(id);
        if (this.workspace.current) {
            this.runtime.refreshToolbox(this.workspace.current);
        }
    }

    /**
     * Initial setup routine called when a workspace is opened.
     * Automatically loads all known extensions and activates builtin ones.
     */
    private async setup() {
        const extensions = await this.list();
        await Promise.all(extensions.map(async extension => {
            const options = { activate: false };
            if (extension.origin === 'builtin') {
                options.activate = true;
            }
            await this.load(extension.manifest.id, options);
        }));
    }
}
