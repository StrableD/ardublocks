import { open } from 'fs/promises';
import { join, resolve, sep } from 'path';
import { Device } from '@/contracts/types/Devices';
import { logger } from '@/features/logging/backend';
import { exists, getBuiltinRoots, getFirstPartyRoots, getThirdPartyRoots, walkFolder } from '@/features/backendUtils';

/**
 * Device catalog that loads built-in and filesystem-provided device definitions.
 */
export class DeviceCatalogService {
    private deviceCache: Map<string, Device> = new Map();
    private loadedRoots: Set<string> = new Set();
    private loading: Promise<void> | null = null;

    constructor() {
        for (const root of this.getDefaultRoots()) {
            this.loadedRoots.add(root);
        }
    }

    /**
     * Loads all configured device roots.
     * @returns A {@link Promise} that resolves when all default and added roots are loaded.
     */
    async loadAll(): Promise<void> {
        this.loading = this.loadInternal();
        await this.loading;
    }

    /**
     * Adds another root directory and reloads the cache.
     * @param path - The filesystem path to the new root directory.
     * @returns A {@link Promise} that resolves when the directory is added and loaded.
     */
    async addRoot(path: string): Promise<void> {
        const resolvedPath = resolve(path);
        if (this.loadedRoots.has(resolvedPath)) {
            return;
        }
        this.loadedRoots.add(resolvedPath);
        await this.loadAll();
    }

    /**
     * Returns all loaded device fqbn keys.
     * @returns A {@link Promise} that resolves to an array of Fully Qualified Board Names (FQBNs).
     */
    async listDeviceFqbns(): Promise<string[]> {
        if (this.loading) {
            await this.loading;
        }
        return Array.from(this.deviceCache.keys());
    }

    /**
     * Returns one loaded device by its Fully Qualified Board Name (FQBN).
     * @param fqbn - The string identifier for the device (e.g. arduino:avr:uno).
     * @returns A {@link Promise} resolving to the {@link Device} if found, or null otherwise.
     */
    async getDeviceByFqbn(fqbn: string): Promise<Device | null> {
        if (this.loading) {
            await this.loading;
        }
        return this.deviceCache.get(fqbn) ?? null;
    }

    /** Returns all loaded devices. */
    async listDevices(): Promise<Device[]> {
        if (this.loading) {
            await this.loading;
        }
        return Array.from(this.deviceCache.values());
    }

    private getDefaultRoots(): string[] {
        const featureName = 'devices';
        return getBuiltinRoots(featureName).concat(getFirstPartyRoots(featureName)).concat(getThirdPartyRoots(featureName));
    }

    private async loadInternal(): Promise<void> {
        this.deviceCache.clear();

        for (const root of this.loadedRoots) {
            if (!(await exists(root))) {
                continue;
            }
            for await (const definitionFolder of walkFolder(root, 'definition.json')) {
                try {
                    const definitionPath = join(definitionFolder, 'definition.json');
                    const file = await open(definitionPath, 'r');
                    const content = await file.readFile('utf8');
                    await file.close();

                    const data = JSON.parse(content);
                    
                    if (!data.fqbn || !data.name || !Array.isArray(data.pins)) {
                        throw new Error('Malformed definition.json: missing required fields (fqbn, name, pins)');
                    }
                    
                    const expectedFolder = resolve(root, ...data.fqbn.split(':'));
                    if (resolve(definitionFolder) !== expectedFolder) {
                        throw new Error(`Path mismatch: expected folder ${expectedFolder}, got ${resolve(definitionFolder)}`);
                    }

                    const device = Device.fromJson(data);
                    this.deviceCache.set(device.getFQBN(), device);
                } catch (error) {
                    logger.warn('Skipping invalid device definition', {
                        definitionFolder,
                        error: error instanceof Error ? error.message : String(error)
                    });
                }
            }
        }
    }
}
