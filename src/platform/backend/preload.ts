import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';

/**
 * Expose protected methods that allow the renderer process to use
 * the ipcRenderer without exposing the entire object
 */
contextBridge.exposeInMainWorld('electron', {
    env: {
        BACKEND_API_URL: process.env.BACKEND_API_URL,
        NODE_ENV: process.env.NODE_ENV,
        PORT: process.env.PORT
    },
    ipcRenderer: {
        invoke: <A>(channel: string, ...args: A[]) => ipcRenderer.invoke(channel, ...args),
        on: <A>(channel: string, callback: (...args: A[]) => void) => ipcRenderer.on(channel, (_event: IpcRendererEvent, ...args: A[]) => callback(...args)),
        removeAllListeners: (channel: string) => ipcRenderer.removeAllListeners(channel)
    }
});

