import { constants } from 'fs';
import { access, open, opendir } from 'fs/promises';
import { join, resolve, sep } from 'path';
import { homedir } from 'os';
import { Device } from '@/contracts/types/Devices';
import { logger } from '@/features/logging/logger';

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

    /** Loads all configured device roots. */
    async loadAll(): Promise<void> {
        this.loading = this.loadInternal();
        await this.loading;
    }

    /** Adds another root directory and reloads the cache. */
    async addRoot(path: string): Promise<void> {
        this.loadedRoots.add(resolve(path));
        await this.loadAll();
    }

    /** Returns all loaded device fqbn keys. */
    async listDeviceFqbns(): Promise<string[]> {
        if (this.loading) {
            await this.loading;
        }
        return Array.from(this.deviceCache.keys());
    }

    /** Returns one loaded device by fqbn. */
    async getDeviceByFqbn(fqbn: string): Promise<Device | null> {
        if (this.loading) {
            await this.loading;
        }
        return this.deviceCache.get(fqbn) ?? null;
    }

    private getDefaultRoots(): string[] {
        //DISCUSSION: Should we extract the path into a utility function?
        const roots = [resolve(process.cwd(), 'dist', 'devices', 'builtin')]; //TODO: Check if the path are correct
        roots.push(resolve(process.cwd(), 'dist', 'devices', 'first-party'));
        roots.push(resolve(homedir(), '.ardublocks/devices')); //DISCUSSION: Should the paths for the user be configurable? If so, should we also support multiple paths (e.g. via env variable or a configuration file)?

        const fromEnv = process.env.ARDUBLOCKS_THIRD_PARTY_DEVICES_DIR;
        if (typeof fromEnv === 'string' && fromEnv.trim().length > 0) {
            roots.push(
                ...fromEnv
                    .split(':')
                    .map(entry => resolve(entry.trim()))
                    .filter(Boolean)
            );
        }

        return roots;
    }

    private async loadInternal(): Promise<void> {
        this.deviceCache.clear();

        for (const root of this.loadedRoots) {
            if (!(await this.exists(root))) {
                continue;
            }
            for await (const definitionFolder of this.walkDefinitionFolders(root)) {
                try {
                    const fqbn = definitionFolder
                        .replace(RegExp('^' + resolve(root) + '/?'), '')
                        .split(sep)
                        .join(':');
                    const definitionPath = join(definitionFolder, 'definition.json');
                    const file = await open(definitionPath, 'r');
                    const content = await file.readFile('utf8');
                    await file.close();

                    const device = Device.fromJson(JSON.parse(content));
                    if (device.getFQBN() !== fqbn) {
                        throw new Error(`FQBN mismatch: expected ${fqbn}, got ${device.getFQBN()}`);
                    }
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

    //DISCUSSION: Is this extractable into a utility function (similar to the one in the extension discovery)?
    private async *walkDefinitionFolders(root: string): AsyncGenerator<string> {
        const resolvedRoot = resolve(root);
        const dir = await opendir(resolvedRoot);

        for await (const entry of dir) {
            const fullPath = join(resolvedRoot, entry.name);
            if (entry.isDirectory()) {
                const definitionPath = join(fullPath, 'definition.json');
                if (await this.exists(definitionPath)) {
                    yield fullPath;
                    continue;
                }
                yield* this.walkDefinitionFolders(fullPath);
            }
        }
    }

    //DISCUSSION: Is this defined twice (extensions) and therefore extractable into a utility function?
    private async exists(path: string): Promise<boolean> {
        try {
            await access(path, constants.F_OK);
            return true;
        } catch {
            return false;
        }
    }
}
