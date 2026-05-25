function getDefaultBackendApiUrl() {
    if (typeof window !== 'undefined' && typeof window.__BACKEND_URL__ === 'string' && window.__BACKEND_URL__) {
        return `${window.__BACKEND_URL__.replace(/\/$/, '')}/api`;
    }

    return 'http://localhost:3001/api';
}

export * from './RuntimeFactory';
export type * from './Client';
export type * from './transport';
export type * from './HttpClient';
export type * from './IpcClient';
