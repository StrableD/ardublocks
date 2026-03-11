/**
 * Generic API response type.
 * All API responses will follow this structure, with the {@link data} field containing the specific response data for each endpoint.
 * The {@link success} field indicates whether the request was successful, and the {@link error} field contains an error message if the request failed.
 */
interface ApiResponse<T = unknown> {
    /** Indicates whether the request was successful */
    success: boolean;
    /** The data returned by the API call */
    data?: T;
    /** The error message if the request failed */
    error?: string;
}

interface ElectronAPI {
    ipcRenderer: {
        invoke: <A, T>(channel: string, ...args: A[]) => Promise<ApiResponse<T>>;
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
