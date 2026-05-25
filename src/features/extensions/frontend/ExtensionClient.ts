import { Client } from '@/features/link/frontend/Client';
import { Transport } from '@/features/link/frontend/transport';
import { ExtensionApi } from '../api';
//TODO: wrap in an runtime (for every client)
export class ExtensionClient extends Client<typeof ExtensionApi> {
    constructor(transport: Transport) {
        super(ExtensionApi, transport);
    }

    list(){
        return this.call('list')
    }

    reload() {
        return this.call('reload')
    }

    bundle(id: string) {
        return this.call('bundle', { id });
    }
}
