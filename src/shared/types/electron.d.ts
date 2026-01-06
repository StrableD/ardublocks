
interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
}

interface ElectronAPI {
    ipcRenderer: {
        invoke: <A,T>(channel: string, ...args: A[]) => Promise<ApiResponse<T>>;
        on: <A>(channel: string, callback: (...args: A[]) => void) => void;
        removeAllListeners: (channel: string) => void;
    };
}

declare global {
    interface Window {
        electron: ElectronAPI;
        __BACKEND_URL__: string;
        __BACKEND_WS_URL__: string;
    }
}

export type { ApiResponse, ElectronAPI };