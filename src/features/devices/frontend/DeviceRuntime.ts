import { Runtime, RuntimeOptions } from '@/features/link/frontend/Runtime';
import { Transport } from '@/features/link/frontend';
import { DeviceClient } from './DeviceClient';
import DeviceRegistry from './DeviceRegistry';

export interface DeviceRuntimeOptions extends RuntimeOptions {}

export class DeviceRuntime extends Runtime {
    protected client: DeviceClient;
    private registry: DeviceRegistry;
    private options?: DeviceRuntimeOptions;

    constructor(transport: Transport) {
        super();
        this.client = new DeviceClient(transport);
        this.registry = new DeviceRegistry();
    }

    async init(options: DeviceRuntimeOptions): Promise<void> {
        this.options = options;
        return await this.loadDevices();
    }

    async listDevices() {
        return this.registry.getLoadedDevices();
    }

    async loadDevices() {
        const devices = await this.client.list();
        return this.registry.loadDevices(devices);
    }

    async getDeviceByFqbn(fqbn: string) {
        return this.registry.getDevice(fqbn);
    }
}
