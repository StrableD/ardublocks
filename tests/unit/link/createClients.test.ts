jest.mock('@/features/link/frontend/ClientFactory', () => ({
    ClientFactory: {
        createHttpClients: jest.fn(),
        createIpcClients: jest.fn()
    }
}));

import { ClientFactory } from '@/features/link/frontend/ClientFactory';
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
        (ClientFactory.createHttpClients as jest.Mock).mockResolvedValue({ transport: 'http' });

        await expect(createClients()).resolves.toEqual({ transport: 'http' });
        expect(ClientFactory.createHttpClients).toHaveBeenCalledTimes(1);
        expect(ClientFactory.createIpcClients).not.toHaveBeenCalled();
    });

    it('uses IPC clients when Electron bridge exists', async () => {
        (globalThis as any).window.electron = {
            ipcRenderer: {}
        };
        (ClientFactory.createIpcClients as jest.Mock).mockResolvedValue({ transport: 'ipc' });

        await expect(createClients()).resolves.toEqual({ transport: 'ipc' });
        expect(ClientFactory.createIpcClients).toHaveBeenCalledTimes(1);
        expect(ClientFactory.createHttpClients).not.toHaveBeenCalled();
    });
});