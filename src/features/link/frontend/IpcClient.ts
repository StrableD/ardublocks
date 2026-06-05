import { ElectronAPI } from '@/contracts/types/electron';
import { ApiMap, ApiRoute } from '../types';
import { Transport } from './Transport';

/**
 * Implements the `IpcTransport` class that provides a transport mechanism for making API requests and handling events using Electron's IPC mechanism.
 * The `IpcTransport` class implements the {@link Transport} interface and provides methods for making API requests using {@link ElectronAPI.ipcRenderer.invoke} and handling real-time events through {@link ElectronAPI.ipcRenderer.on}.
 * The {@link IpcClient} class extends the `IpcTransport` class and serves as a concrete implementation of the transport mechanism for frontend applications in an Electron environment.
 */
class IpcTransport implements Transport {
    private ipc: ElectronAPI['ipcRenderer'];

    /**
     * Creates an instance of `IpcTransport` and initializes the IPC renderer for communication with the Electron main process.
     */
    constructor() {
        if (!window.electron?.ipcRenderer) {
            throw new Error('Electron IPC is not available. Are you running in Electron?');
        }
        this.ipc = window.electron.ipcRenderer;
    }

    handleEmits(type: string, onData: (data: string) => void): void {
        this.ipc.on(type, (_event, data: string) => {
            onData(data);
        });
    }

    async request<API extends ApiMap, RouteKey extends keyof ApiMap['routes']>(req: {
        prefix: API['prefix'];
        route: RouteKey;
        method: API['routes'][RouteKey]['method'];
        body?: API['routes'][RouteKey]['req'];
    }): Promise<API['routes'][RouteKey]['res'] extends ApiRoute<unknown, infer Res> ? Res : never> {
        if (!this.ipc) {
            throw new Error('IPC transport is not available');
        }
        return await this.ipc.invoke(`api:${req.prefix}:${req.route}`, req.body);
    }
}

/**
 * The `IpcClient` class extends the {@link IpcTransport} class and serves as a concrete implementation of the transport mechanism for frontend applications in an Electron environment.
 * It can be used directly in frontend code to make API requests to the backend and handle real-time events through Electron's IPC mechanism.
 * @see {@link IpcTransport} for the underlying implementation of the IPC request and event handling logic.
 */
export class IpcClient extends IpcTransport implements Transport {}
