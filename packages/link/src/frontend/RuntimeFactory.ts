import { ArduinoRuntime } from '@ardublocks/arduino-cli/frontend';
import { DeviceRuntime } from '@ardublocks/devices/frontend';
import { ExtensionRuntime } from '@ardublocks/extensions/frontend';
import { getDefaultBackendApiUrl } from '..';
import { HttpClient } from './HttpClient';

/**
 * Defines the `Runtimes` type that encapsulates the different runtime implementations for the currently implemented features.
 */
export type Runtimes = {
    device: DeviceRuntime;
    extension: ExtensionRuntime;
    arduino: ArduinoRuntime;
};

/**
 * Creates the HTTP-based runtimes for the different features.
 * @param baseUrl - The base URL for the HTTP client to connect to the backend API. If not provided, it will default to the value returned by `getDefaultBackendApiUrl()`.
 * @returns A promise resolving to the created runtimes.
 */
async function createHttpRuntimes(baseUrl?: string): Promise<Runtimes> {
    const transport = new HttpClient(baseUrl);
    return {
        device: new DeviceRuntime(transport),
        extension: new ExtensionRuntime(transport),
        arduino: new ArduinoRuntime(transport, { runtime: 'web' })
    };
}

/**
 * Creates the IPC-based runtimes for the different features.
 * @returns A promise resolving to the created runtimes.
 */
async function createIpcRuntimes(): Promise<Runtimes> {
    const { IpcClient } = await import('./IpcClient');
    const transport = new IpcClient();
    return {
        device: new DeviceRuntime(transport),
        extension: new ExtensionRuntime(transport),
        arduino: new ArduinoRuntime(transport, { runtime: 'electron' })
    };
}

/**
 * Factory function to create the appropriate runtimes based on the environment (Electron or Web).
 * @returns A promise resolving to the created runtimes.
 */
export async function createRuntimes() {
    const isElectron = Boolean(typeof window !== 'undefined' && window.Electron);

    if (isElectron) {
        return await createIpcRuntimes();
    } else {
        return await createHttpRuntimes(getDefaultBackendApiUrl());
    }
}
