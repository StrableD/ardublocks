import { Client } from '@/features/link/frontend/Client';
import { Method } from '@/features/link/types';
import { DeviceApi } from '../api';
import { Transport } from '@/features/link/frontend/transport';

export class DeviceClient extends Client<typeof DeviceApi> {

    constructor(transport: Transport) {
        super(DeviceApi, transport);
    }
    protected readonly routes = {
        list: { method: Method.GET },
        'by-fqbn': { method: Method.GET }
    } as const;

    list() {
        return this.call('list');
    }

    getByFqbn(fqbn: string) {
        return this.call('by-fqbn', { fqbn });
    }
}
