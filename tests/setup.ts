// Global test setup
import 'jest-environment-jsdom'

// Mock Electron APIs for testing
global.window = Object.create(window)
global.window.electronAPI = {
  invoke: jest.fn(),
  on: jest.fn(),
  removeAllListeners: jest.fn(),
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  arduino: {
    getAvailableBoards: jest.fn(),
    compileCode: jest.fn(),
    uploadCode: jest.fn()
  },
  project: {
    newProject: jest.fn(),
    openProject: jest.fn(),
    saveProject: jest.fn(),
    exportProject: jest.fn()
  },
  serial: {
    listPorts: jest.fn(),
    openMonitor: jest.fn(),
    closeMonitor: jest.fn(),
    sendData: jest.fn(),
    onData: jest.fn(),
    offData: jest.fn()
  },
  settings: {
    get: jest.fn(),
    set: jest.fn(),
    getAll: jest.fn()
  },
  system: {
    getVersion: jest.fn(),
    showMessageBox: jest.fn(),
    openExternal: jest.fn()
  }
}

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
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
global.fetch = jest.fn()

// Console suppression for tests
global.console = {
  ...console,
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
}
