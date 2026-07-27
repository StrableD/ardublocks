import { Method } from '@ardublocks/link';
import { Client, type Transport } from '@ardublocks/link/frontend/api';
import { DeviceApi } from '../api';

/**
 * DeviceClient is the frontend counterpart to {@link DeviceServer}.
 * It provides methods to interact with the device definitions managed by the {@link DeviceServer}.
 * The DeviceClient uses the API routes defined in {@link DeviceApi} to request device information from the backend.
 * @see {@link DeviceServer} for the backend implementation that manages device definitions
 * @see {@link DeviceApi} for the API routes used to interact with the DeviceServer
 */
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
