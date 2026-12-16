import * as ExtensionService from '../bindings/ardublocks/packages/extensions/backend/extensionservice.js';

export interface ExtensionClientOptions {
    runtime?: string;
}

export class ExtensionClient {
    async list() {
        return await ExtensionService.List();
    }

    async getBundle(id: string) {
        return await ExtensionService.GetBundle(id);
    }

    async reload() {
        return await ExtensionService.Reload();
    }

    async install(source: string, type: 'local' | 'zip' | 'git' = 'local') {
        return await ExtensionService.Install(source, type);
    }

    async uninstall(id: string) {
        return await ExtensionService.Uninstall(id);
    }
}
