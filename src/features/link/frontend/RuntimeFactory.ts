import { DeviceRuntime } from '@/features/devices/frontend';
import { ExtensionRuntime } from '@/features/extensions/frontend/';
import { ArduinoRuntime } from '@/features/arduino-cli/frontend';
import { HttpClient } from './HttpClient';

export type Runtimes = {
    device: DeviceRuntime;
    extension: ExtensionRuntime;
    arduino: ArduinoRuntime;
};

function getDefaultBackendApiUrl() {
    if (typeof window !== 'undefined' && typeof window.__BACKEND_URL__ === 'string' && window.__BACKEND_URL__) {
        return `${window.__BACKEND_URL__.replace(/\/$/, '')}/api`;
    }

    return 'http://localhost:3001/api';
}

export async function createRuntimes() {
    const isElectron = Boolean(typeof window !== 'undefined' && window.electron);

    if (isElectron) {
        return await RuntimeFactory.createIpcRuntimes();
    } else {
        return await RuntimeFactory.createHttpRuntimes(getDefaultBackendApiUrl());
    }
}

export class RuntimeFactory {
    static async createHttpRuntimes(baseUrl?: string): Promise<Runtimes> {
        const transport = new HttpClient(baseUrl);
        return {
            device: new DeviceRuntime(transport),
            extension: new ExtensionRuntime(transport),
            arduino: new ArduinoRuntime(transport, { runtime: 'web' })
        };
    }

    static async createIpcRuntimes(): Promise<Runtimes> {
        const { IpcClient } = await import('./IpcClient');
        const transport = new IpcClient();
        return {
            device: new DeviceRuntime(transport),
            extension: new ExtensionRuntime(transport),
            arduino: new ArduinoRuntime(transport, { runtime: 'electron' })
        };
    }
}
