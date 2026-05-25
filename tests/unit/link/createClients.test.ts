jest.mock('@/features/link/frontend/ClientFactory', () => ({
    ClientFactory: {
        createHttpClients: jest.fn(),
        createIpcClients: jest.fn()
    }
}));

import { RuntimeFactory } from '@/features/link/frontend/RuntimeFactory';
import { createClients } from '@/features/link/frontend';

describe('createClients', () => {
    const originalWindow = (globalThis as typeof globalThis & { window?: unknown }).window;

    beforeEach(() => {
        (globalThis as any).window = {};
        jest.clearAllMocks();
    });

    afterEach(() => {
        (globalThis as any).window = originalWindow;
    });

    it('uses HTTP clients in a browser environment', async () => {
        (RuntimeFactory.createHttpRuntimes as jest.Mock).mockResolvedValue({ transport: 'http' });

        await expect(createClients()).resolves.toEqual({ transport: 'http' });
        expect(RuntimeFactory.createHttpRuntimes).toHaveBeenCalledTimes(1);
        expect(RuntimeFactory.createIpcRuntimes).not.toHaveBeenCalled();
    });

    it('uses IPC clients when Electron bridge exists', async () => {
        (globalThis as any).window.electron = {
            ipcRenderer: {}
        };
        (RuntimeFactory.createIpcRuntimes as jest.Mock).mockResolvedValue({ transport: 'ipc' });

        await expect(createClients()).resolves.toEqual({ transport: 'ipc' });
        expect(RuntimeFactory.createIpcRuntimes).toHaveBeenCalledTimes(1);
        expect(RuntimeFactory.createHttpRuntimes).not.toHaveBeenCalled();
    });
});