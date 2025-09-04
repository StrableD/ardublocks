// Import types from shared types
import type { ArduinoBoard, CompileResult, UploadResult, ProjectData, SerialPortInfo, SerialMessage } from '../shared/types'

// Complete Electron API for renderer process
export interface ElectronAPI {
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

// Extend Window interface for TypeScript
declare global {
  interface Window {
    electronAPI: ElectronAPI
    APP_VERSION: string
  }
}
