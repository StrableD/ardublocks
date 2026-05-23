import { ClientFactory } from './ClientFactory';

function getDefaultBackendApiUrl() {
    if (typeof window !== 'undefined' && typeof window.__BACKEND_URL__ === 'string' && window.__BACKEND_URL__) {
        return `${window.__BACKEND_URL__.replace(/\/$/, '')}/api`;
    }

    return 'http://localhost:3001/api';
}

export { ClientFactory } from './ClientFactory';
export type * from './Client';
export type * from './transport';
export type * from './HttpClient';
export type * from './IpcClient';

export async function createClients() {
    const isElectron = Boolean(typeof window !== 'undefined' && window.electron);

    if (isElectron) {
        return await ClientFactory.createIpcClients();
    } else {
        return await ClientFactory.createHttpClients(getDefaultBackendApiUrl());
    }
}