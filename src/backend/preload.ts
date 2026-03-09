import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';

/**
 * Expose protected methods that allow the renderer process to use
 * the ipcRenderer without exposing the entire object
 */
contextBridge.exposeInMainWorld('electron', {
    ipcRenderer: {
        invoke: <A>(channel: string, ...args: A[]) => ipcRenderer.invoke(channel, ...args),
        on: <A>(channel: string, callback: (...args: A[]) => void) => ipcRenderer.on(channel, (_event: IpcRendererEvent, ...args: A[]) => callback(...args)),
        removeAllListeners: (channel: string) => ipcRenderer.removeAllListeners(channel)
    }
});

