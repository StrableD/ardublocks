import { open } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { DiscoveryService } from '@ardublocks/link/backend/api';
import { logger } from '@ardublocks/logging/backend';
import { Device } from '../types';

/**
 * Device catalog that loads built-in and filesystem-provided device definitions.
 * @deprecated Use Wails backend bindings instead (DeviceCatalogService.ts in Go).
 */
export class DeviceCatalogService extends DiscoveryService<Device> {
    private deviceCache: Map<string, Device> = new Map();
    private loadedRoots: Set<string> = new Set();
    private loading?: Promise<void>;

    constructor() {
        super();
        for (const root of this.getDefaultRoots()) {
            this.loadedRoots.add(root);
        }
    }

    /**
     * Loads all configured device roots.
     * @returns A {@link Promise} that resolves when all default and added roots are loaded.
     */
    async discoverAll(): Promise<void> {
        this.loading = this.loadInternal();
        await this.loading;
    }

    async listAll(): Promise<Device[]> {
        if (this.loading) {
            await this.loading;
        }
        return Array.from(this.deviceCache.values());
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
        await this.discoverAll();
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
     * Retrieves a loaded device definition by its FQBN.
     *
     * @param fqbn - The Fully Qualified Board Name of the device.
     * @returns A promise resolving to the {@link Device} definition or `undefined` if not found.
     */
    async getDeviceByFqbn(fqbn: string): Promise<Device | undefined> {
        if (this.loading) {
            await this.loading;
        }
        return this.deviceCache.get(fqbn) ?? undefined;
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
        return this.getBuiltinRoots(featureName).concat(this.getFirstPartyRoots(featureName)).concat(this.getThirdPartyRoots(featureName));
    }

    private async loadInternal(): Promise<void> {
        this.deviceCache.clear();

        for (const root of this.loadedRoots) {
            if (!(await this.exists(root))) {
                continue;
            }
            for await (const definitionFolder of this.walkFolder(root, 'definition.json')) {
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
