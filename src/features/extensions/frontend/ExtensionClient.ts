import { Client } from '@/features/link/frontend/Client';
import { Transport } from '@/features/link/frontend/Transport';
import { ExtensionApi } from '../api';

export class ExtensionClient extends Client<typeof ExtensionApi> {
    constructor(transport: Transport) {
        super(ExtensionApi, transport);
    }

    list() {
        return this.call('list');
    }

    reload() {
        return this.call('reload');
    }

    bundle(id: string) {
        return this.call('bundle', { id });
    }

    install(source: string) {
        return this.call('install', { source });
    }

    uninstall(id: string) {
        return this.call('uninstall', { id });
    }
}
