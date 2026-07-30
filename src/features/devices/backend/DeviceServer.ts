import { Device } from '@/contracts/types/Devices';
import { DeviceCatalogService } from './DeviceCatalogService';
import { DeviceApi } from '../api';
import { Server } from '@/features/link/backend/Server';
import { Handler } from '@/features/link/backend/Handler';
import { logger } from '@/features/logging/backend';

/**
 * The `DeviceServer` class is responsible for managing device definitions on the backend and providing them to the frontend.
 * It uses the `DeviceCatalogService` to load device definitions from various sources (e.g. built-in, user-provided) and caches them for efficient retrieval.
 * The `DeviceServer` exposes API routes defined in `DeviceApi`.
 * Device definitions are expected to be in JSON format and follow a specific directory structure based on their FQBN.
 * @see {@link DeviceCatalogService} for details on how device definitions are loaded and managed
 * @see {@link DeviceApi} for the API routes exposed by the DeviceServer
 */
export class DeviceServer extends Server<typeof DeviceApi> {
    private catalog = new DeviceCatalogService();

    /**
     * Initializes the DeviceServer.
     * The constructor is private to enforce the singleton pattern. Use {@link getInstance} to access the single instance of DeviceServer.
     * Device definitions are loaded from the default feature-owned paths under `src/devices/` upon initialization.
     * @see {@link getInstance} for accessing the DeviceServer instance
     * @see {@link addDevicePath} for adding additional paths to load device definitions from
     * @internal
     */
    constructor(handler: Handler) {
        super(DeviceApi, handler);
        void this.catalog.loadAll().catch(error => {
            logger.warn('Failed to preload device catalog', {
                error: error instanceof Error ? error.message : String(error)
            });
        });
        this.setupHandlers({
            list: async () => {
                return this.getLoadedDevices();
            },
            'by-fqbn': async req => {
                return this.getDeviceByFQBN(req.fqbn);
            }
        });
    }

    /**
     * Looks up a device by its Fully Qualified Board Name (FQBN) in the device cache.
     * The device must be loaded into the cache (via {@link loadDevices}) before it can be retrieved.
     * @param deviceFQBN - the FQBN to get the {@link Device} for
     * @returns The {@link Device} with the specified FQBN or null if it isn't loaded
     */
    private async getDeviceByFQBN(deviceFQBN: string): Promise<Device | null> {
        return this.catalog.getDeviceByFqbn(deviceFQBN);
    }

    /**
     * Gets a list of all loaded devices.
     * This only returns the FQBNs of the loaded devices, not the full device definitions. To get a device definition, use {@link getDeviceByFQBN}.
     * Devices must be loaded into the cache (via {@link loadDevices}) before they can be retrieved.
     * @returns A {@link Promise} that resolves to a {@link Array} of the FQBNs loaded in the device cache
     */
    private async getLoadedDevices(): Promise<Device[]> {
        return await this.catalog
            .listDeviceFqbns()
            .then(fqbns => Promise.all(fqbns.map(fqbn => this.catalog.getDeviceByFqbn(fqbn))))
            .then(devices => devices.filter((device): device is Device => device !== null));
    }

    /**
     * Adds a new path to load device definitions from. If the path has already been added, it will not be added again.
     * Device definitions from the new path will be loaded and added to the device cache.
     * Device definitions must be in JSON format and follow the expected directory structure for their FQBN.
     * @param path - the path to the device definitions to be loaded
     * @returns A {@link Promise} that resolves when the device definitions from the new path have been loaded and added to the cache
     * @see [schema](src/devices/schema.json) for the expected format of device definition files
     */
    async addDevicePath(path: string): Promise<void> {
        await this.catalog.addRoot(path);
    }
}
