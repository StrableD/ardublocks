import { Device } from '@/shared/types/Devices';
import { resolve, sep } from 'path';
import { open, opendir } from 'fs/promises';
import { logger } from '@/backend/logger';

/**
 * The DeviceServer class is responsible for managing device definitions on the backend.
 * It loads device definitions from specified directories, caches them, and provides methods to retrieve devices.
 * Device definitions are expected to be in JSON format ([see schema](../devices/schema.json)) and located in a directory structure that reflects their FQBN (Fully Qualified Board Name).
 */
export class DeviceServer {
    private static instance: DeviceServer | null = null;
    private deviceCache: Map<string, Device> = new Map();
    private loadedDevicePaths: Set<string> = new Set(['src/backend/devices/']);
    private loading: Promise<void> | null = null;

    /**
     * Initializes the DeviceServer.
     * The constructor is private to enforce the singleton pattern. Use {@link getInstance} to access the single instance of DeviceServer.
     * Device definitions are loaded from the default path 'src/backend/devices/' upon initialization.
     * @see {@link getInstance} for accessing the DeviceServer instance
     * @see {@link addDevicePath} for adding additional paths to load device definitions from
     * @internal
     */
    private constructor() {
        this.loading = this.loadDevices().catch(error => {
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
        return this.deviceCache.get(deviceFQBN) || null;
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
        return Array.from(this.deviceCache.keys());
    }

    /**
     * Adds a new path to load device definitions from. If the path has already been added, it will not be added again.
     * Device definitions from the new path will be loaded and added to the device cache.
     * Device definitions must be in JSON format and follow the expected directory structure for their FQBN.
     * @param path - the path to the device definitions to be loaded
     * @returns A {@link Promise} that resolves when the device definitions from the new path have been loaded and added to the cache
     * @see [schema](../devices/schema.json) for the expected format of device definition files
     */
    async addDevicePath(path: string): Promise<void> {
        if (!this.loadedDevicePaths.has(path)) {
            this.loadedDevicePaths.add(path);
            await this.loadDevices();
        } else {
            logger.warn(`Device path ${path} is already loaded.`);
        }
    }

    /**
     * Loads all device definitions from the loaded paths into the device cache.
     * Device definitions are expected to be in JSON format and located in a directory structure that reflects their FQBN.
     * @returns A {@link Promise} that resolves when all device definitions from the loaded paths have been loaded into the cache
     * @see [schema](../devices/schema.json) for the expected format of device definition files
     * @internal
     */
    private async loadDevices(): Promise<void> {
        for (const path of this.loadedDevicePaths) {
            for await (const definitionPath of this.traverseDirectory(path)) {
                const fqbn = definitionPath
                    .replace(RegExp('^' + (await resolve(path)) + '/?'), '')
                    .split(sep)
                    .join(':');
                const device = await this.loadDeviceDefinition(fqbn, path);
                this.deviceCache.set(device.getFQBN(), device);
            }
        }
    }

    /**
     * Traverses a directory and yields the paths of all JSON files named 'definition.json'.
     * Device definition files are expected to be named 'definition.json' and located in a directory structure that reflects their FQBN.
     * @param path - the path to the folder containing the device definition files
     * @returns An {@link AsyncGenerator} that yields the paths of all device definition files found in the specified directory and its subdirectories
     * @throws Will throw an error if an unexpected file is found in the device definitions directory (i.e., a file that is not a directory or a 'definition.json' file)
     * @see [schema](../devices/schema.json) for the expected format of device definition files
     * @internal
     */
    private async *traverseDirectory(path: string): AsyncGenerator<string> {
        const resolvedPath = await resolve(path);
        const dir = await opendir(resolvedPath);
        for await (const entry of dir) {
            if (entry.isDirectory()) {
                yield* await this.traverseDirectory(resolve(resolvedPath, entry.name));
            } else if (entry.isFile() && entry.name === 'definition.json') {
                yield resolvedPath;
            } else if (entry.isFile() && entry.name === 'schema.json') {
                continue; // Ignore schema files
            } else {
                throw new Error(`Unexpected file ${entry.name} in device definitions directory ${resolvedPath}`);
            }
        }
    }

    /**
     * Loads a device definition from a JSON file.
     * The device definition file is expected to be named 'definition.json' and located in a directory structure that reflects the device's FQBN.
     * @param deviceFQBN - the FQBN of the device to load
     * @param definitionPath - the path to the root directory of the definition structure
     * @returns A {@link Promise} that resolves to a {@link Device} from the `definition.json`
     * @throws Will throw an error if the device definition file cannot be read, parsed, or if the FQBN in the device definition does not match the expected FQBN based on the directory structure
     * @see [schema](../devices/schema.json) for the expected format of device definition files
     * @internal
     */
    private async loadDeviceDefinition(deviceFQBN: string, definitionPath: string): Promise<Device> {
        const path = resolve(definitionPath, ...deviceFQBN.split(':'), 'definition.json');
        const file = await open(path, 'r');
        const content = await file.readFile('utf8');
        await file.close();
        const device = Device.fromJson(JSON.parse(content));
        if (device.getFQBN() !== deviceFQBN) {
            throw new Error(`Device FQBN mismatch: expected ${deviceFQBN}, got ${device.getFQBN()}`);
        }
        return device;
    }
}
