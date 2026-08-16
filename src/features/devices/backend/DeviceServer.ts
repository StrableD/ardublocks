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
     * Initializes the DeviceServer and attaches device API route handlers.
     * Starts preloading device definitions from default catalog roots in the background.
     *
     * @param handler - Transport handler implementation to bind routes to.
     * @see {@link addDevicePath} for adding additional directories to load device definitions from.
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
     * Looks up a device by its Fully Qualified Board Name (FQBN) in the device catalog.
     *
     * @param deviceFQBN - The FQBN string to query the device definition for.
     * @returns A promise resolving to the {@link Device} with the specified FQBN or `null` if not found.
     */
    private async getDeviceByFQBN(deviceFQBN: string): Promise<Device | null> {
        return this.catalog.getDeviceByFqbn(deviceFQBN);
    }

    /**
     * Gets a list of all loaded device definitions.
     *
     * @returns A promise resolving to an array of loaded {@link Device} objects.
     */
    private async getLoadedDevices(): Promise<Device[]> {
        return await this.catalog.listDevices();
    }

    /**
     * Adds a new path to load device definitions from.
     * Scans the new directory and reloads the catalog cache.
     *
     * @param path - Filesystem path containing device definition files.
     * @returns A promise that resolves when the device definitions have been loaded and cached.
     */
    async addDevicePath(path: string): Promise<void> {
        await this.catalog.addRoot(path);
    }
}
