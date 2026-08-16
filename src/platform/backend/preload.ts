/**
 * Preload script for Electron renderer process.
 * Safely exposes a secure subset of Electron APIs and environment variables to the renderer window via `contextBridge`.
 */

import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';

/**
 * Expose protected methods and runtime environment configuration to the renderer process
 * via `window.electron` without exposing the entire `ipcRenderer` object.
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

