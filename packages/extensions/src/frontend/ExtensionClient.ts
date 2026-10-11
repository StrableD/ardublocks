import { Client, type Transport } from '@ardublocks/link/frontend/api';
import { ExtensionApi } from '../api';
import * as ExtensionService from '../bindings/ardublocks/packages/extensions/backend/extensionservice.js';

export type ExtensionClientRuntime = 'web' | 'electron';

export interface ExtensionClientOptions {
    runtime?: ExtensionClientRuntime;
}

export class ExtensionClient extends Client<typeof ExtensionApi> {
    public readonly runtime: ExtensionClientRuntime;

    constructor(transport?: Transport, options?: ExtensionClientOptions) {
        super(ExtensionApi, transport as Transport);
        const isDesktop = typeof window !== 'undefined' && ((window as any).wails !== undefined || (window as any).Electron !== undefined);
        this.runtime = options?.runtime ?? (isDesktop ? 'electron' : 'web');
    }

    async list() {
        if (this.runtime === 'electron') {
            return await ExtensionService.List() as any;
        }
        return await this.call('list');
    }
    async getBundle(id: string) {
        return await ExtensionService.GetBundle(id);
    }

    async reload() {
        if (this.runtime === 'electron') {
            return await ExtensionService.Reload();
        }
        return await this.call('reload');
    }

    bundle(id: string) {
        if (this.runtime === 'electron') {
            throw new Error('bundle() is not supported in electron runtime. Use HTTP imports instead.');
        }
        return this.call('bundle', { id });
    }

    async install(source: string, type: 'local' | 'zip' | 'git' = 'local') {
        if (this.runtime === 'electron') {
            if ((ExtensionService as any).Install) {
                return await (ExtensionService as any).Install(source, type);
            }
            const { Call } = await import('@wailsio/runtime');
            return await Call.ByName('ardublocks/packages/extensions/backend.ExtensionService.Install', source, type);
        }
        return this.call('install', { source });
    }

    async uninstall(id: string) {
        if (this.runtime === 'electron') {
            if ((ExtensionService as any).Uninstall) {
                return await (ExtensionService as any).Uninstall(id);
            }
            const { Call } = await import('@wailsio/runtime');
            return await Call.ByName('ardublocks/packages/extensions/backend.ExtensionService.Uninstall', id);
        }
        return this.call('uninstall', { id });
    }
}
