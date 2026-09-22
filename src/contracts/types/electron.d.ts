/**
 * Defines the structure of the {@link ElectronAPI} exposed to the renderer process.
 * This includes methods for invoking IPC calls to the main process and listening for IPC events.
 * The `invoke` method is used for making asynchronous requests to the main process, while the `on` method is used for subscribing to events emitted by the main process.
 * The `removeAllListeners` method allows for cleaning up event listeners when they are no longer needed.
 */
interface ElectronAPI {
    env: RuntimeEnvironment;
    ipcRenderer: {
        invoke: <A, T>(channel: string, ...args: A[]) => Promise<T>;
        on: <A>(channel: string, callback: (...args: A[]) => void) => void;
        removeAllListeners: (channel: string) => void;
    };
}

/**
 * Defines the runtime environment configuration.
 * This includes optional properties like the backend API URL, the node environment, and the port.
 */
interface RuntimeEnvironment {
    /** The URL of the backend API, if defined. */
    BACKEND_API_URL?: string;
    /** The node environment, e.g., 'development' or 'production'. */
    NODE_ENV?: string;
    /** The port on which the server is running. */
    PORT?: string;
}

/**
 * Adds the `electron` property to the global {@link Window} interface to allow TypeScript to recognize the {@link ElectronAPI} when accessed in the electron renderer process.
 * Also adds global constants for the backend API URLs, which can be used throughout the renderer process to make API calls without hardcoding the URLs.
 */
declare global {
    interface Window {
        /** The Electron API exposed to the renderer process in the electron environment */
        electron: ElectronAPI;
        /** Runtime environment values exposed by the frontend host. */
        __ARDUBLOCKS_ENV__?: RuntimeEnvironment;
    }
}

export type { ElectronAPI, RuntimeEnvironment };
