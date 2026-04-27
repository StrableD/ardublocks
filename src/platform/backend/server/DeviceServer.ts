import { Device } from '@/contracts/types/Devices';
import { DeviceCatalogService } from '@/features/devices/backend';
import { logger } from '@/features/logging/logger';

/**
 * The DeviceServer class is responsible for managing device definitions on the backend.
 * It loads device definitions from specified directories, caches them, and provides methods to retrieve devices.
 * Device definitions are expected to be in JSON format ([see schema](src/devices/schema.json)) and located in a directory structure that reflects their FQBN (Fully Qualified Board Name).
 */
export class DeviceServer {
    private static instance: DeviceServer | null = null;
    private catalog = new DeviceCatalogService();
    private loading: Promise<void> | null = null;

    /**
     * Initializes the DeviceServer.
     * The constructor is private to enforce the singleton pattern. Use {@link getInstance} to access the single instance of DeviceServer.
    * Device definitions are loaded from the default feature-owned paths under `src/devices/` upon initialization.
     * @see {@link getInstance} for accessing the DeviceServer instance
     * @see {@link addDevicePath} for adding additional paths to load device definitions from
     * @internal
     */
    private constructor() {
        this.loading = this.catalog.loadAll().catch(error => {
            logger.error(
                'Failed to load devices during DeviceServer initialization:',
                {
                    error: error instanceof Error ? error.message : String(error),
                    stack: error instanceof Error ? error.stack : undefined,
                },
            );
        });
    }

    /**
     * Gets the singleton instance of the DeviceServer. If the instance does not exist, it is created.
     * @returns The singleton instance of the server
     */
    static getInstance(): DeviceServer {
        if (!DeviceServer.instance) {
            DeviceServer.instance = new DeviceServer();
        }
        return DeviceServer.instance;
    }

    /**
     * Looks up a device by its Fully Qualified Board Name (FQBN) in the device cache.
     * The device must be loaded into the cache (via {@link loadDevices}) before it can be retrieved.
     * @param deviceFQBN - the FQBN to get the {@link Device} for
     * @returns The {@link Device} with the specified FQBN or null if it isn't loaded
     */
    async getDeviceByFQBN(deviceFQBN: string): Promise<Device | null> {
        if (this.loading) {
            await this.loading;
        }
        return this.catalog.getDeviceByFqbn(deviceFQBN);
    }

    /**
     * Gets a list of all loaded devices.
     * This only returns the FQBNs of the loaded devices, not the full device definitions. To get a device definition, use {@link getDeviceByFQBN}.
     * Devices must be loaded into the cache (via {@link loadDevices}) before they can be retrieved.
     * @returns A {@link Promise} that resolves to a {@link Array} of the FQBNs loaded in the device cache
     */
    async getLoadedDevices(): Promise<string[]> {
        if (this.loading) {
            await this.loading;
        }
        return this.catalog.listDeviceFqbns();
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
