import { contextBridge, ipcRenderer } from 'electron'
import type { ArduinoBoard, CompileResult, UploadResult, ProjectData, SerialPortInfo, SerialMessage } from '../shared/types'

/**
 * Preload script for secure communication between main and renderer process
 * Exposes Arduino and system APIs to the frontend
 */

// Complete Electron API for ArduBlocks
export interface ArduBlocksAPI {
  // Logging
  log: (...args: any[]) => void
  error: (...args: any[]) => void
  warn: (...args: any[]) => void

  // Arduino API
  arduino: {
    getAvailableBoards(): Promise<ArduinoBoard[]>
    compileCode(code: string, boardFqbn?: string): Promise<CompileResult>
    uploadCode(code: string, boardFqbn?: string, port?: string): Promise<UploadResult>
  }

  // Project API
  project: {
    newProject(): Promise<ProjectData>
    openProject(): Promise<{ success: boolean; project?: ProjectData; error?: string }>
    saveProject(project: ProjectData, filePath?: string): Promise<{ success: boolean; filePath?: string; error?: string }>
    exportProject(project: ProjectData, filePath: string): Promise<{ success: boolean; error?: string }>
  }

  // Serial API
  serial: {
    listPorts(): Promise<SerialPortInfo[]>
    openMonitor(port?: string, baudRate?: number): Promise<{ success: boolean; error?: string }>
    closeMonitor(): Promise<{ success: boolean; error?: string }>
    sendData(data: string): Promise<{ success: boolean; error?: string }>
    onData(callback: (data: SerialMessage) => void): void
    offData(callback: (data: SerialMessage) => void): void
  }

  // Settings API
  settings: {
    get(key: string): Promise<any>
    set(key: string, value: any): Promise<void>
    getAll(): Promise<Record<string, any>>
  }

  // System API
  system: {
    getVersion(): Promise<string>
    showMessageBox(options: any): Promise<any>
    openExternal(url: string): Promise<void>
  }
}

// Arduino API implementation
const arduinoAPI = {
  getAvailableBoards: (): Promise<ArduinoBoard[]> => 
    ipcRenderer.invoke('arduino:detect-boards'),
  compileCode: (code: string, boardFqbn?: string): Promise<CompileResult> => 
    ipcRenderer.invoke('arduino:compile', code, boardFqbn),
  uploadCode: (code: string, boardFqbn?: string, port?: string): Promise<UploadResult> => 
    ipcRenderer.invoke('arduino:upload', code, boardFqbn, port)
}

// Project API implementation
const projectAPI = {
  newProject: (): Promise<ProjectData> => 
    ipcRenderer.invoke('project:new'),
  openProject: () => 
    ipcRenderer.invoke('project:open'),
  saveProject: (project: ProjectData, filePath?: string) => 
    ipcRenderer.invoke('project:save', project, filePath),
  exportProject: (project: ProjectData, filePath: string) => 
    ipcRenderer.invoke('project:export', project, filePath)
}

// Serial API implementation
const serialAPI = {
  listPorts: (): Promise<SerialPortInfo[]> => 
    ipcRenderer.invoke('serial:list-ports'),
  openMonitor: (port?: string, baudRate?: number) => 
    ipcRenderer.invoke('serial:open-monitor', port, baudRate),
  closeMonitor: () => 
    ipcRenderer.invoke('serial:close-monitor'),
  sendData: (data: string) => 
    ipcRenderer.invoke('serial:send-data', data),
  onData: (callback: (data: SerialMessage) => void) => {
    ipcRenderer.on('serial:data', (_, data) => callback(data))
  },
  offData: (callback: (data: SerialMessage) => void) => {
    ipcRenderer.removeListener('serial:data', (_, data) => callback(data))
  }
}

// Settings API implementation
const settingsAPI = {
  get: (key: string) => 
    ipcRenderer.invoke('settings:get', key),
  set: (key: string, value: any) => 
    ipcRenderer.invoke('settings:set', key, value),
  getAll: () => 
    ipcRenderer.invoke('settings:get-all')
}

// System API implementation
const systemAPI = {
  getVersion: () => 
    ipcRenderer.invoke('app:get-version'),
  showMessageBox: (options: any) => 
    ipcRenderer.invoke('app:show-message-box', options),
  openExternal: (url: string) => 
    ipcRenderer.invoke('app:open-external', url)
}

// Complete API object
const electronAPI: ArduBlocksAPI = {
  // Logging
  log: (...args: any[]) => console.log('[ArduBlocks]', ...args),
  error: (...args: any[]) => console.error('[ArduBlocks]', ...args),
  warn: (...args: any[]) => console.warn('[ArduBlocks]', ...args),

  // APIs
  arduino: arduinoAPI,
  project: projectAPI,
  serial: serialAPI,
  settings: settingsAPI,
  system: systemAPI
}

// Expose the API to the renderer process
contextBridge.exposeInMainWorld('electronAPI', electronAPI)

// Expose version information
contextBridge.exposeInMainWorld('APP_VERSION', process.env.npm_package_version || '1.0.0')

// Global event handlers
ipcRenderer.on('app:theme-changed', (_, theme) => {
  window.dispatchEvent(new CustomEvent('theme-changed', { detail: theme }))
})

ipcRenderer.on('app:language-changed', (_, language) => {
  window.dispatchEvent(new CustomEvent('language-changed', { detail: language }))
})

// Cleanup on window unload
window.addEventListener('beforeunload', () => {
  ipcRenderer.removeAllListeners('serial:data')
  ipcRenderer.removeAllListeners('app:theme-changed')
  ipcRenderer.removeAllListeners('app:language-changed')
})

// TypeScript global declarations
declare global {
  interface Window {
    electronAPI: ArduBlocksAPI
    APP_VERSION: string
  }
}
