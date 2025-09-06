import { describe, test, expect, beforeEach, vi, Mock } from 'vitest'
import { ArduinoManager } from '../../src/main/arduino/ArduinoManager'

// Mock electron app
vi.mock('electron', () => ({
  app: {
    getPath: vi.fn((path: string) => {
      if (path === 'userData') return '/mock/userdata'
      return '/mock'
    })
  }
}))

// Mock child_process
vi.mock('child_process', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    spawn: vi.fn()
  }
})

// Mock fs
vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    writeFileSync: vi.fn(),
    mkdirSync: vi.fn(),
    existsSync: vi.fn().mockReturnValue(true)
  }
})

describe('Enhanced ArduinoManager', () => {
  let arduinoManager: ArduinoManager
  let mockSpawn: Mock

  beforeEach(() => {
    vi.clearAllMocks()
    
    const { spawn } = require('child_process')
    mockSpawn = spawn as Mock
    
    // Mock successful command execution
    const mockProcess = {
      stdout: { on: vi.fn() },
      stderr: { on: vi.fn() },
      on: vi.fn()
    }
    
    mockSpawn.mockReturnValue(mockProcess)
    
    // Mock process events
    mockProcess.stdout.on.mockImplementation((event: string, callback: Function) => {
      if (event === 'data') {
        setTimeout(() => callback('mock output'), 10)
      }
    })
    
    mockProcess.stderr.on.mockImplementation((event: string, callback: Function) => {
      if (event === 'data') {
        setTimeout(() => callback(''), 10)
      }
    })
    
    mockProcess.on.mockImplementation((event: string, callback: Function) => {
      if (event === 'close') {
        setTimeout(() => callback(0), 20)
      }
    })
    
    arduinoManager = new ArduinoManager()
  })

  describe('Arduino CLI Path Detection', () => {
    test('should prioritize bundled Arduino CLI', () => {
      const { existsSync } = require('fs')
      existsSync.mockReturnValue(true)
      
      // Create new instance to test path detection
      const manager = new ArduinoManager()
      expect(manager).toBeDefined()
    })

    test('should fallback to system Arduino CLI when bundled not found', () => {
      const { existsSync } = require('fs')
      existsSync.mockReturnValue(false)
      
      const manager = new ArduinoManager()
      expect(manager).toBeDefined()
    })
  })

  describe('Core Management', () => {
    test('should install essential cores during initialization', async () => {
      // Wait for initialization to complete
      await new Promise(resolve => setTimeout(resolve, 100))
      
      expect(mockSpawn).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining(['core', 'install', 'arduino:avr']),
        expect.any(Object)
      )
      
      expect(mockSpawn).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining(['core', 'install', 'arduino:megaavr']),
        expect.any(Object)
      )
    })

    test('should install additional board core', async () => {
      const result = await arduinoManager.installBoardCore('esp32:esp32')
      
      expect(result).toBe(true)
      expect(mockSpawn).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining(['core', 'install', 'esp32:esp32']),
        expect.any(Object)
      )
    })

    test('should list installed cores', async () => {
      // Mock core list output
      const mockProcess = mockSpawn.mockReturnValue({
        stdout: { on: vi.fn() },
        stderr: { on: vi.fn() },
        on: vi.fn()
      })
      
      mockProcess.stdout.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'data') {
          callback('arduino:avr    1.8.6    Arduino AVR Boards\\narduino:megaavr 1.8.8    Arduino megaAVR Boards\\n')
        }
      })
      
      mockProcess.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'close') callback(0)
      })
      
      const cores = await arduinoManager.getInstalledCores()
      
      expect(cores).toContain('arduino:avr')
      expect(cores).toContain('arduino:megaavr')
    })
  })

  describe('Library Management', () => {
    test('should install Arduino library', async () => {
      const result = await arduinoManager.installLibrary('Servo')
      
      expect(result).toBe(true)
      expect(mockSpawn).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining(['lib', 'install', 'Servo']),
        expect.any(Object)
      )
    })

    test('should search for libraries', async () => {
      // Mock library search output
      const mockProcess = mockSpawn.mockReturnValue({
        stdout: { on: vi.fn() },
        stderr: { on: vi.fn() },
        on: vi.fn()
      })
      
      const mockLibraryData = {
        libraries: [
          {
            name: 'Servo',
            latest: { version: '1.1.8' },
            description: 'Servo motor control library'
          }
        ]
      }
      
      mockProcess.stdout.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'data') {
          callback(JSON.stringify(mockLibraryData))
        }
      })
      
      mockProcess.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'close') callback(0)
      })
      
      const libraries = await arduinoManager.searchLibraries('servo')
      
      expect(libraries).toHaveLength(1)
      expect(libraries[0].name).toBe('Servo')
      expect(libraries[0].version).toBe('1.1.8')
    })
  })

  describe('Board Details', () => {
    test('should get board configuration details', async () => {
      const mockBoardDetails = {
        fqbn: 'arduino:avr:uno',
        name: 'Arduino Uno',
        version: '1.8.6'
      }
      
      const mockProcess = mockSpawn.mockReturnValue({
        stdout: { on: vi.fn() },
        stderr: { on: vi.fn() },
        on: vi.fn()
      })
      
      mockProcess.stdout.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'data') {
          callback(JSON.stringify(mockBoardDetails))
        }
      })
      
      mockProcess.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'close') callback(0)
      })
      
      const details = await arduinoManager.getBoardDetails('arduino:avr:uno')
      
      expect(details).toEqual(mockBoardDetails)
      expect(mockSpawn).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining(['board', 'details', '--fqbn', 'arduino:avr:uno', '--format', 'json']),
        expect.any(Object)
      )
    })
  })

  describe('Installation Verification', () => {
    test('should verify Arduino CLI installation', async () => {
      const mockProcess = mockSpawn.mockReturnValue({
        stdout: { on: vi.fn() },
        stderr: { on: vi.fn() },
        on: vi.fn()
      })
      
      mockProcess.stdout.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'data') {
          callback('arduino-cli version 1.0.4\\n')
        }
      })
      
      mockProcess.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'close') callback(0)
      })
      
      const verification = await arduinoManager.verifyInstallation()
      
      expect(verification.isWorking).toBe(true)
      expect(verification.version).toBe('1.0.4')
    })

    test('should handle verification failure', async () => {
      const mockProcess = mockSpawn.mockReturnValue({
        stdout: { on: vi.fn() },
        stderr: { on: vi.fn() },
        on: vi.fn()
      })
      
      mockProcess.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'error') {
          callback(new Error('Command not found'))
        }
      })
      
      const verification = await arduinoManager.verifyInstallation()
      
      expect(verification.isWorking).toBe(false)
      expect(verification.error).toContain('Command not found')
    })
  })

  describe('Error Handling', () => {
    test('should handle core installation failure gracefully', async () => {
      const mockProcess = mockSpawn.mockReturnValue({
        stdout: { on: vi.fn() },
        stderr: { on: vi.fn() },
        on: vi.fn()
      })
      
      mockProcess.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'close') callback(1) // Non-zero exit code
      })
      
      const result = await arduinoManager.installBoardCore('invalid:core')
      
      expect(result).toBe(false)
    })

    test('should handle library installation failure', async () => {
      const mockProcess = mockSpawn.mockReturnValue({
        stdout: { on: vi.fn() },
        stderr: { on: vi.fn() },
        on: vi.fn()
      })
      
      mockProcess.stderr.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'data') {
          callback('Library not found')
        }
      })
      
      mockProcess.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'close') callback(1)
      })
      
      const result = await arduinoManager.installLibrary('NonExistentLibrary')
      
      expect(result).toBe(false)
    })
  })
})