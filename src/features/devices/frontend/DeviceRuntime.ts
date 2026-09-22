import { Runtime, RuntimeOptions } from '@/features/link/frontend/Runtime';
import { Transport } from '@/features/link/frontend';
import { DeviceClient } from './DeviceClient';
import DeviceRegistry from './DeviceRegistry';

/** The options for the {@link DeviceRuntime} constructor */
export type DeviceRuntimeOptions = RuntimeOptions

/**
 * The `DeviceRuntime` class serves as the main interface for the frontend to interact with the device management functionalities.
 * It encapsulates the {@link DeviceClient} and provides methods to initialize the runtime, manage connected devices, and interact with the device registry.
 */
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
        let device = this.registry.getDevice(fqbn);
        if (!device) {
            const data = await this.client.getByFqbn(fqbn);
            if (data) {
                this.registry.loadDevices([data]);
                device = this.registry.getDevice(fqbn);
            }
        }
        return device;
    }

    getCurrentDevice() {
        return this.registry.peekCurrentDevice();
    }

    setCurrentDevice(fqbn: string) {
        this.registry.setCurrentDevice(fqbn);
    }
}
