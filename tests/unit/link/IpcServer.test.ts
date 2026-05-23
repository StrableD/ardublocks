import { Method } from '../../../src/features/link/types';

const mockHandle = jest.fn();
const mockRemoveHandler = jest.fn();
const mockSend = jest.fn();
const mockGetFocusedWindow = jest.fn();

jest.mock('electron', () => {
    class BrowserWindow {
        webContents = { send: mockSend };
        isDestroyed(): boolean {
            return false;
        }
    }

    return {
        ipcMain: {
            handle: mockHandle,
            removeHandler: mockRemoveHandler
        },
        BaseWindow: {
            getFocusedWindow: mockGetFocusedWindow
        },
        BrowserWindow
    };
});

import { IpcServer } from '../../../src/features/link/backend/IpcServer';

describe('IpcServer', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('registers channel handlers with api prefix and forwards payload', async () => {
        const server = new IpcServer({
            isDestroyed: () => false,
            webContents: { send: mockSend }
        } as unknown as Electron.BrowserWindow);

        server.handle(
            {
                prefix: 'device',
                route: 'list',
                method: Method.GET
            } as any,
            async () => ['arduino:avr:uno'] as any
        );

        expect(mockHandle).toHaveBeenCalledWith('api:device:list', expect.any(Function));

        const invokeHandler = mockHandle.mock.calls[0][1] as (_event: unknown, payload: unknown) => Promise<unknown>;
        await expect(invokeHandler({}, undefined)).resolves.toEqual(['arduino:avr:uno']);
    });

    test('returns error message string when route handler fails', async () => {
        const server = new IpcServer({
            isDestroyed: () => false,
            webContents: { send: mockSend }
        } as unknown as Electron.BrowserWindow);

        server.handle(
            {
                prefix: 'arduino',
                route: 'compileCode',
                method: Method.POST
            } as any,
            async () => {
                throw new Error('compile failed');
            }
        );

        const invokeHandler = mockHandle.mock.calls[0][1] as (_event: unknown, payload: unknown) => Promise<unknown>;
        await expect(invokeHandler({}, { code: 'void loop(){}' })).resolves.toBe('compile failed');
    });

    test('emit sends events to non-destroyed window', async () => {
        const server = new IpcServer({
            isDestroyed: () => false,
            webContents: { send: mockSend }
        } as unknown as Electron.BrowserWindow);

        await server.emit('serial:data', 'payload');

        expect(mockSend).toHaveBeenCalledWith('serial:data', 'payload');
    });

    test('stop unregisters all registered channels', async () => {
        const server = new IpcServer({
            isDestroyed: () => false,
            webContents: { send: mockSend }
        } as unknown as Electron.BrowserWindow);

        server.handle({ prefix: 'device', route: 'list', method: Method.GET } as any, async () => [] as any);
        server.handle({ prefix: 'extension', route: 'list', method: Method.GET } as any, async () => [] as any);

        await server.stop();

        expect(mockRemoveHandler).toHaveBeenCalledWith('api:device:list');
        expect(mockRemoveHandler).toHaveBeenCalledWith('api:extension:list');
    });
});
