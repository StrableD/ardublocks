/**
 * @fileoverview Controller managing extension lifecycle, including block loading, toolbox synchronization, library dependencies, and activation state.
 */

import type { ArduinoRuntime } from '@ardublocks/arduino-cli/frontend';
import type { ExtensionClient, ExtensionRuntime } from '@ardublocks/extensions/frontend';
import { logger } from '@ardublocks/logging/frontend';
import type { EventBus } from './EventBus';
import type { WorkspaceController } from './WorkspaceController';

/**
 * Controller for managing extensions, their loading states, and necessary libraries.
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
        private client?: ExtensionClient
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
     * Loads an extension into the runtime and optionally activates it.
     *
     * @param id - The ID of the extension to load.
     * @param options - Additional options (e.g., whether to auto-activate).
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
     * Deactivates and unloads an extension from the runtime.
     *
     * @param id - The ID of the extension to unload.
     */
    async unload(id: string) {
        await this.deactivate(id);
        await this.runtime.unloadExtension(id);
        this.eventBus.emit('extensionUnloaded', id);
    }

    /**
     * Activates a loaded extension, resolving and installing its required libraries first.
     *
     * @param id - The ID of the extension to activate.
     */
    async activate(id: string) {
        if (!this.runtime.isExtensionLoaded(id)) {
            await this.runtime.loadExtension(id);
            this.eventBus.emit('extensionLoaded', id);
        }
        const libraries = await this.getLibraries(id);
        for (const library of libraries) {
            try {
                await this.arduinoRuntime.installLibrary(library.name, library.version);
            } catch (e) {
                logger.warn(`Failed to install library ${library.name} for extension ${id}:`, { error: e });
            }
        }
        await this.runtime.activateExtension(id, this.workspace.current);
        this.eventBus.emit('extensionActivated', id);
    }

    /**
     * Deactivates an active extension.
     *
     * @param id - The ID of the extension to deactivate.
     */
    async deactivate(id: string) {
        await this.runtime.deactivateExtension(id, this.workspace.current);
        this.eventBus.emit('extensionDeactivated', id);
    }

    /**
     * Checks if a given extension is currently active.
     *
     * @param id - The ID of the extension.
     * @returns True if the extension is active, false otherwise.
     */
    isActive(id: string) {
        return this.runtime.isExtensionActive(id);
    }

    /**
     * Retrieves the list of required libraries for a specific extension.
     *
     * @param id - The ID of the extension.
     * @returns A promise resolving to an array of library requirements.
     */
    async getLibraries(id: string) {
        const metadata = await this.runtime.getExtensionMetadata(id);
        if (!metadata) {
            throw new Error(`Extension with id ${id} not found`);
        }
        return this.runtime.getLibraries(id);
    }

    /**
     * Lists metadata for all available extensions.
     *
     * @returns A promise resolving to an array of extension metadata.
     */
    list() {
        return this.runtime.listExtensionMetadata();
    }

    private getClient(): ExtensionClient {
        return this.client ?? this.runtime.client;
    }

    /**
     * Installs a new extension from a given source URL or path.
     * @param source - The installation source.
     * @param type - The install type ('local', 'zip', 'git').
     */
    async install(source: string, type: 'local' | 'zip' | 'git' = 'local') {
        await this.getClient().install(source, type);
        await this.runtime.loadExtensionMetadata();
        if (this.workspace.current) {
            this.runtime.refreshToolbox(this.workspace.current);
        }
    }

    /**
     * Uninstalls an extension completely.
     * @param id - The ID of the extension.
     */
    async uninstall(id: string) {
        await this.getClient().uninstall(id);
        await this.runtime.loadExtensionMetadata();
        if (this.workspace.current) {
            this.runtime.refreshToolbox(this.workspace.current);
        }
    }

    /**
     * Updates the locale for extension messages and refreshes the workspace toolbox.
     *
     * @param locale - Target locale tag (e.g. 'en', 'de').
     */
    setLocale(locale: string) {
        this.runtime.setLocale(locale, this.workspace.current);
    }

    /**
     * Internal setup method to load and potentially activate available extensions
     * based on their origin (e.g. builtin).
     */
    private async setup() {
        const extensions = await this.list();
        await Promise.all(
            extensions.map(async extension => {
                try {
                    const options = { activate: false };
                    if (extension.origin === 'builtin') {
                        options.activate = true;
                    }
                    if (extension.origin !== 'third-party') {
                        await this.load(extension.manifest.id, options);
                    }
                } catch (e) {
                    logger.warn(`Failed to load/activate extension ${extension.manifest.id}:`, { error: e });
                }
            })
        );
    }
}
