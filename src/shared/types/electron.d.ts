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
    /** Unique identifier for this request, used for correlation and tracing */
    requestId?: string;
    /** When the response was generated (epoch milliseconds) */
    timestamp?: number;
    /** The type of operation (e.g., 'compile', 'upload', 'list_devices', 'serial_open') */
    operation?: string;
}

/**
 * Defines the structure of the {@link ElectronAPI} exposed to the renderer process.
 * This includes methods for invoking IPC calls to the main process and listening for IPC events.
 * The `invoke` method is used for making asynchronous requests to the main process, while the `on` method is used for subscribing to events emitted by the main process.
 * The `removeAllListeners` method allows for cleaning up event listeners when they are no longer needed.
 */
interface ElectronAPI {
    ipcRenderer: {
        invoke: <A, T>(channel: string, ...args: A[]) => Promise<ApiResponse<T>>;
        on: <A>(channel: string, callback: (...args: A[]) => void) => void;
        removeAllListeners: (channel: string) => void;
    };
}

/**
 * Adds the `electron` property to the global {@link Window} interface to allow TypeScript to recognize the {@link ElectronAPI} when accessed in the electron renderer process.
 * Also adds global constants for the backend API URLs, which can be used throughout the renderer process to make API calls without hardcoding the URLs.
 */
declare global {
    interface Window {
        /** The Electron API exposed to the renderer process in the electron environment */
        electron: ElectronAPI;
        /** The base URL for the backend API */
        __BACKEND_URL__: string;
        /** The WebSocket URL for the backend API */
        __BACKEND_WS_URL__: string;
    }
}

export type { ApiResponse, ElectronAPI };
