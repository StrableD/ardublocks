import { ApiResponse, ElectronAPI } from "@/contracts/types/electron";
import { ReducedRoute } from "../types";
import { Transport } from "./transport";

class IpcTransport implements Transport {
    private ipc: ElectronAPI['ipcRenderer'];

    protected constructor() {
        if (!window.electron?.ipcRenderer) {
            throw new Error('Electron IPC is not available. Are you running in Electron?');
        }
        this.ipc = window.electron.ipcRenderer;
    }

    async request<Req, Res>(feature: string, route: ReducedRoute, payload?: Req): Promise<ApiResponse<Res>> {
        if (!this.ipc) {
            throw new Error('IPC transport is not available');
        }
        return (await this.ipc.invoke(`${feature}:${route.name}`, payload));
    }
}

export class IpcClient extends IpcTransport implements Transport {
    constructor() {
        super();
    }
}