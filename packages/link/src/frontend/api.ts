import { getDefaultBackendApiUrl } from '..';
import { HttpClient } from './HttpClient';
import type { Transport } from './Transport';

export * from './Client';
export * from './Runtime';
export * from './Service';
export * from './Transport';

export async function createClient(): Promise<Transport> {
    const isElectron = Boolean(typeof window !== 'undefined' && window.Electron);

    if (isElectron) {
        const { IpcClient } = await import('./IpcClient');
        return new IpcClient();
    } else {
        return new HttpClient(getDefaultBackendApiUrl());
    }
}
