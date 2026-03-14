import { Device } from '@/shared/types/Devices';
import { resolve, sep } from 'path';
import { open, opendir } from 'fs/promises';

export class DeviceServer {
    private static instance: DeviceServer | null = null;
    private deviceCache: Map<string, Device> = new Map();
    private loadedDevicePaths: Set<string> = new Set(['src/backend/devices/']);

    private constructor() {
        this.loadDevices()
    }

    static getInstance(): DeviceServer {
        if (!DeviceServer.instance) {
            DeviceServer.instance = new DeviceServer();
        }
        return DeviceServer.instance;
    }

    async getDeviceByFQBN(deviceFQBN: string): Promise<Device | null> {
        return this.deviceCache.get(deviceFQBN) || null;
    }

    async getLoadedDevices(): Promise<string[]> {
        return Array.from(this.deviceCache.keys());
    }

    async addDevicePath(path: string): Promise<void> {
        if (!this.loadedDevicePaths.has(path)) {
            this.loadedDevicePaths.add(path);
            await this.loadDevices();
        } else {
            console.warn(`Device path ${path} is already loaded.`);
        }
    }

    private async loadDevices(): Promise<void> {
        for (const path of this.loadedDevicePaths) {
            for await (const definitionPath of this.traverseDirectory(path)) {
                const fqbn = definitionPath
                    .replace(RegExp('^' + await resolve(path) + '/?'), '')
                    .split(sep)
                    .join(':');
                const device = await this.loadDeviceDefinition(fqbn, path);
                this.deviceCache.set(device.getFQBN(), device);
            }
        }
    }

    private async *traverseDirectory(path: string): AsyncGenerator<string> {
        const resolvedPath = await resolve(path);
        const dir = await opendir(resolvedPath);
        for await (const entry of dir) {
            if (entry.isDirectory()) {
                yield* await this.traverseDirectory(resolve(resolvedPath, entry.name));
            } else if (entry.isFile() && entry.name === 'definition.json') {
                yield resolvedPath;
            }
        }
    }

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
