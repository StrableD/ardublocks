import { ElectronAPI } from '@/contracts/types/electron';
import { ApiMap, ApiRoute } from '../types';
import { Transport } from './transport';

class IpcTransport implements Transport {
    private ipc: ElectronAPI['ipcRenderer'];

    protected constructor() {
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
    }): Promise<API['routes'][RouteKey]['res'] extends ApiRoute<any, infer Res> ? Res : never> {
        if (!this.ipc) {
            throw new Error('IPC transport is not available');
        }
        return await this.ipc.invoke(`api:${req.prefix}:${req.route}`, req.body);
    }
}

export class IpcClient extends IpcTransport implements Transport {
    constructor() {
        super();
    }
}
