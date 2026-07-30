import type { ExtensionRuntime } from '@/features/extensions/frontend';
import type { WorkspaceController } from './WorkspaceController';
import type { EventBus } from './EventBus';
import type { ArduinoRuntime } from '@/features/arduino-cli/frontend';

export class ExtensionController {
    constructor(
        private runtime: ExtensionRuntime,
        private arduinoRuntime: ArduinoRuntime,
        private workspace: WorkspaceController,
        private eventBus: EventBus
    ) {
        eventBus.on('workspaceOpened', () => {
            this.setup().then(() => {
                if (workspace.current) {
                    runtime.refreshToolbox(workspace.current);
                }
            });
        });
    }

    async load(id: string, options?: { activate?: boolean }) {
        await this.runtime.loadExtension(id);
        this.eventBus.emit('extensionLoaded', id);
        if (options?.activate) {
            await this.activate(id);
        }
    }

    async unload(id: string) {
        await this.deactivate(id);
        await this.runtime.unloadExtension(id);
        this.eventBus.emit('extensionUnloaded', id);
    }

    async activate(id: string) {
        const libraries = await this.getLibraries(id);
        for (const library of libraries) {
            await this.arduinoRuntime.installLibrary(library.name, library.version);
        }
        await this.runtime.activateExtension(id, this.workspace.current);
        this.eventBus.emit('extensionActivated', id);
    }

    async deactivate(id: string) {
        await this.runtime.deactivateExtension(id, this.workspace.current);
        this.eventBus.emit('extensionDeactivated', id);
    }

    isActive(id: string) {
        return this.runtime.isExtensionActive(id);
    }

    async getLibraries(id: string) {
        const metadata = await this.runtime.getExtensionMetadata(id);
        if (!metadata) {
            throw new Error(`Extension with id ${id} not found`);
        }
        return this.runtime.getLibraries(id);
    }

    list() {
        return this.runtime.listExtensionMetadata();
    }

    private async setup() {
        const extensions = await this.list();
        return extensions.forEach(async extension => {
            const options = { activate: false };
            if (extension.origin === 'builtin') {
                options.activate = true;
            }
            if (extension.origin !== 'third-party') {
                await this.load(extension.manifest.id, options);
            }
        });
    }
}
