import { ipcMain, IpcMainInvokeEvent } from 'electron';
import { Handler } from './handler';
import { ApiMap } from '../types';

class IpcHandler implements Handler {
    private mainWindow: Electron.BrowserWindow;
    private channels: string[] = [];

    constructor(mainWindow?: Electron.BrowserWindow) {
        this.mainWindow = mainWindow || (Electron.BaseWindow.getFocusedWindow() as Electron.BrowserWindow) || new Electron.BrowserWindow();
    }

    handle<API extends ApiMap, RouteKey extends keyof ApiMap['routes']>(
        req: { prefix: API['prefix']; route: RouteKey; method: API['routes'][RouteKey]['method'] },
        handler: (req: API['routes'][RouteKey]['req']) => Promise<API['routes'][RouteKey]['res']>
    ): void {
        const channel = `api:${req.prefix}:${req.route}`;
        ipcMain.handle(channel, async (_event: IpcMainInvokeEvent, payload: API['routes'][RouteKey]['req']) => {
            try {
                return await handler(payload);
            } catch (error) {
                return error instanceof Error ? error.message : 'Unknown error';
            }
        });
        this.channels.push(channel);
    }

    async emit(type: string, data: string): Promise<void> {
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
            this.mainWindow.webContents.send(type, data);
        }
    }

    async start(): Promise<void> {
    }

    async stop(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            try {
                this.channels.forEach(channel => {
                    ipcMain.removeHandler(channel);
                });
                this.channels = [];
                resolve();
            } catch (error) {
                reject(error);
            }
        });
    }
}

export class IpcServer extends IpcHandler implements Handler {
    constructor(mainWindow?: Electron.BrowserWindow) {
        super(mainWindow);
    }
}