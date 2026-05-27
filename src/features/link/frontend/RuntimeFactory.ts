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

async function createHttpRuntimes(baseUrl?: string): Promise<Runtimes> {
    const transport = new HttpClient(baseUrl);
    return {
        device: new DeviceRuntime(transport),
        extension: new ExtensionRuntime(transport),
        arduino: new ArduinoRuntime(transport, { runtime: 'web' })
    };
}

async function createIpcRuntimes(): Promise<Runtimes> {
    const { IpcClient } = await import('./IpcClient');
    const transport = new IpcClient();
    return {
        device: new DeviceRuntime(transport),
        extension: new ExtensionRuntime(transport),
        arduino: new ArduinoRuntime(transport, { runtime: 'electron' })
    };
}

export async function createRuntimes() {
    const isElectron = Boolean(typeof window !== 'undefined' && window.electron);

    if (isElectron) {
        return await createIpcRuntimes();
    } else {
        return await createHttpRuntimes(getDefaultBackendApiUrl());
    }
}
