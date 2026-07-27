import { type IpcMainInvokeEvent, ipcMain } from 'electron';
import type { ApiMap } from '../types';
import type { Handler } from './Handler';

/**
 * Implements the {@link Handler} interface using Electron's IPC mechanism for communication between the main process and renderer processes.
 * The `IpcHandler` class uses `ipcMain` to handle IPC calls from renderer processes for API routes defined in the {@link ApiMap}, and can emit events back to the renderer processes using the `webContents.send` method.
 * It manages the lifecycle of the IPC handlers, allowing them to be registered and unregistered as needed.
 * The {@link IpcServer} class extends `IpcHandler` and can be used directly as a server implementation for handling API requests and emitting events in an Electron application.
 */
class IpcHandler implements Handler {
    private mainWindow: Electron.BrowserWindow;
    private channels: string[] = [];

    /**
     * Creates an instance of `IpcHandler` with an optional reference to the main Electron BrowserWindow. If no window is provided, it attempts to get the currently focused window or creates a new one if none are available.
     * @param mainWindow - An optional reference to the main Electron BrowserWindow. If not provided, the handler will attempt to use the currently focused window or create a new one.
     */
    constructor(mainWindow?: Electron.BrowserWindow) {
        this.mainWindow = mainWindow || (Electron.BaseWindow.getFocusedWindow() as Electron.BrowserWindow) || new Electron.BrowserWindow();
    }

    /**
     * Registers an IPC invocation handler with Electron's `ipcMain`.
     *
     * @typeParam API - The {@link ApiMap} schema.
     * @typeParam RouteKey - The route key identifier.
     * @param req - Route descriptor with prefix, route, and method.
     * @param handler - Handler function processing requests and returning response promises.
     */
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

    /**
     * Emits an IPC event to the main window renderer process via `webContents.send`.
     *
     * @param type - The event name/channel.
     * @param data - The serialized event payload string.
     * @returns A promise that resolves when the event is dispatched.
     */
    async emit(type: string, data: string): Promise<void> {
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
            this.mainWindow.webContents.send(type, data);
        }
    }

    /**
     * Starts the IPC transport handler (no-op for IPC as channels are registered on handle).
     *
     * @returns A promise that resolves immediately.
     */
    async start(): Promise<void> {}

    /**
     * Unregisters all registered IPC handlers from `ipcMain`.
     *
     * @returns A promise that resolves when all IPC handlers have been removed.
     */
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

/**
 * The `IpcServer` class extends the {@link IpcHandler} class and implements the {@link Handler} interface, providing a concrete implementation for handling API requests and emitting events using Electron's IPC mechanism.
 * It can be used directly as a server implementation in an Electron application to manage communication between the main process and renderer processes.
 * @see {@link IpcHandler} for the underlying implementation of the IPC handling logic.
 */
export class IpcServer extends IpcHandler implements Handler {}
