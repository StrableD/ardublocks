import { Method } from '@src/features/link/types';
import { IpcClient } from '@src/features/link/frontend/IpcClient';

describe('IpcClient', () => {
    const originalWindow = globalThis.window;

    beforeEach(() => {
        globalThis.window = {} as typeof originalWindow;
        jest.clearAllMocks();
    });

    afterEach(() => {
        globalThis.window = originalWindow;
    });

    test('throws when electron IPC bridge is unavailable', () => {
        expect(() => new IpcClient()).toThrow('Electron IPC is not available');
    });

    test('invokes api-prefixed channel with payload', async () => {
        const invoke = jest.fn().mockResolvedValue({ ok: true });
        globalThis.window = {
            electron: {
                ipcRenderer: {
                    invoke
                }
            }
        } as unknown as typeof originalWindow;

        const client = new IpcClient();
        const result = await client.request({
            prefix: 'device',
            route: 'by-fqbn',
            method: Method.GET,
            body: { fqbn: 'arduino:avr:uno' }
        });

        expect(invoke).toHaveBeenCalledWith('api:device:by-fqbn', { fqbn: 'arduino:avr:uno' });
        expect(result).toEqual({ ok: true });
    });
});
