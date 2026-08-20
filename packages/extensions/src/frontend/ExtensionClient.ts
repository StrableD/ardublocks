import { Client, type Transport } from '@ardublocks/link/frontend/api';
import { ExtensionApi } from '../api';
import * as ExtensionService from '../bindings/ardublocks/packages/extensions/backend/extensionservice.js';

export type ExtensionClientRuntime = 'web' | 'electron';

export interface ExtensionClientOptions {
    runtime?: ExtensionClientRuntime;
}

export class ExtensionClient extends Client<typeof ExtensionApi> {
    public readonly runtime: ExtensionClientRuntime;

    constructor(transport: Transport, options?: ExtensionClientOptions) {
        super(ExtensionApi, transport);
        this.runtime = options?.runtime ?? 'web';
    }

    async list() {
        if (this.runtime === 'electron') {
            return await ExtensionService.List() as any;
        }
        return await this.call('list');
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

    install(source: string) {
        return this.call('install', { source });
    }

    uninstall(id: string) {
        return this.call('uninstall', { id });
    }
}
