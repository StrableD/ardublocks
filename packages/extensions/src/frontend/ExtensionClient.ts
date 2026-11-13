import * as ExtensionService from '../bindings/ardublocks/packages/extensions/backend/extensionservice.js';

export interface ExtensionClientOptions {
    runtime?: string;
}

export class ExtensionClient {
    constructor(_transport?: unknown, _options?: ExtensionClientOptions) {}

    async list() {
        return (await ExtensionService.List()) as any;
    }

    async getBundle(id: string) {
        return await ExtensionService.GetBundle(id);
    }

    async reload() {
        return await ExtensionService.Reload();
    }

    async install(source: string, type: 'local' | 'zip' | 'git' = 'local') {
        if ((ExtensionService as any).Install) {
            return await (ExtensionService as any).Install(source, type);
        }
        const { Call } = await import('@wailsio/runtime');
        return await Call.ByName('ardublocks/packages/extensions/backend.ExtensionService.Install', source, type);
    }

    async uninstall(id: string) {
        if ((ExtensionService as any).Uninstall) {
            return await (ExtensionService as any).Uninstall(id);
        }
        const { Call } = await import('@wailsio/runtime');
        return await Call.ByName('ardublocks/packages/extensions/backend.ExtensionService.Uninstall', id);
    }
}
