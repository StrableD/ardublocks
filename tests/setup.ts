// Global test setup for Vitest
import { vi } from 'vitest'

// Mock Electron APIs for testing
global.window = Object.create(window)
global.window.electronAPI = {
  invoke: vi.fn(),
  on: vi.fn(),
  removeAllListeners: vi.fn(),
  log: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  arduino: {
    getAvailableBoards: vi.fn(),
    compileCode: vi.fn(),
    uploadCode: vi.fn()
  },
  project: {
    newProject: vi.fn(),
    openProject: vi.fn(),
    saveProject: vi.fn(),
    exportProject: vi.fn()
  },
  serial: {
    listPorts: vi.fn(),
    openMonitor: vi.fn(),
    closeMonitor: vi.fn(),
    sendData: vi.fn(),
    onData: vi.fn(),
    offData: vi.fn()
  },
  settings: {
    get: vi.fn(),
    set: vi.fn(),
    getAll: vi.fn()
  },
  system: {
    getVersion: vi.fn(),
    showMessageBox: vi.fn(),
    openExternal: vi.fn()
  }
}

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}
global.localStorage = localStorageMock

// Mock navigator
Object.defineProperty(window, 'navigator', {
  value: {
    language: 'en-US',
    languages: ['en-US', 'en']
  },
  writable: true
})

// Mock fetch for i18n
global.fetch = vi.fn()

// Console suppression for tests
global.console = {
  ...console,
  log: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  info: vi.fn(),
  debug: vi.fn(),
}
