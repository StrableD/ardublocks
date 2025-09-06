import { describe, test, expect, beforeEach, vi, afterEach } from 'vitest'

// Mock Capacitor import before importing the managers
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: {
    writeFile: vi.fn(),
    readFile: vi.fn(),
    readdir: vi.fn(),
    mkdir: vi.fn(),
    Directory: {
      Documents: 'Documents'
    }
  }
}))

import { WebArduinoManager } from '../../src/shared/arduino/WebArduinoManager'
import { MobileArduinoManager } from '../../src/shared/arduino/MobileArduinoManager'

// Mock global objects
const mockFetch = vi.fn()
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  key: vi.fn(),
  length: 0
}

const mockNavigator = {
  share: vi.fn()
}

const mockCapacitorFilesystem = {
  writeFile: vi.fn(),
  readFile: vi.fn(),
  readdir: vi.fn(),
  mkdir: vi.fn(),
  Directory: {
    Documents: 'Documents'
  }
}

describe('WebArduinoManager', () => {
  let webManager: WebArduinoManager

  beforeEach(() => {
    vi.stubGlobal('fetch', mockFetch)
    webManager = new WebArduinoManager()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  describe('Board Management', () => {
    test('should detect default Arduino boards', async () => {
      const boards = await webManager.detectBoards()
      
      expect(boards).toHaveLength(6)
      expect(boards[0]).toMatchObject({
        name: 'Arduino Uno',
        fqbn: 'arduino:avr:uno'
      })
      expect(boards.some(board => board.name === 'Arduino Nano')).toBe(true)
      expect(boards.some(board => board.name === 'Arduino Mega 2560')).toBe(true)
    })

    test('should get board details', async () => {
      const boardDetails = await webManager.getBoardDetails('arduino:avr:uno')
      
      expect(boardDetails).toMatchObject({
        fqbn: 'arduino:avr:uno',
        name: 'Arduino Uno'
      })
    })

    test('should return null for unknown board', async () => {
      const boardDetails = await webManager.getBoardDetails('unknown:board:fqbn')
      expect(boardDetails).toBeNull()
    })
  })

  describe('Code Compilation', () => {
    test('should compile valid Arduino code locally', async () => {
      const validCode = `
        void setup() {
          pinMode(13, OUTPUT);
        }
        
        void loop() {
          digitalWrite(13, HIGH);
          delay(1000);
          digitalWrite(13, LOW);
          delay(1000);
        }
      `
      
      const result = await webManager.compileSketch(validCode, 'arduino:avr:uno')
      
      expect(result.success).toBe(true)
      expect(result.output).toContain('Compilation successful')
      expect(result.size).toBeDefined()
      expect(result.size!.program).toBeGreaterThan(0)
    })

    test('should fail compilation for invalid code', async () => {
      const invalidCode = 'invalid arduino code'
      
      const result = await webManager.compileSketch(invalidCode, 'arduino:avr:uno')
      
      expect(result.success).toBe(false)
      expect(result.error).toContain('Validation errors')
    })

    test('should attempt server compilation when available', async () => {
      // Mock successful health check
      mockFetch.mockResolvedValueOnce({
        ok: true
      })
      
      // Mock successful compilation
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          success: true,
          output: 'Server compilation successful'
        })
      })
      
      const code = `
        void setup() { pinMode(13, OUTPUT); }
        void loop() { digitalWrite(13, HIGH); }
      `
      
      const result = await webManager.compileSketch(code, 'arduino:avr:uno')
      
      expect(mockFetch).toHaveBeenCalledWith('/api/health', { method: 'GET' })
      expect(result.success).toBe(true)
    })

    test('should fallback to local compilation when server unavailable', async () => {
      // Mock failed health check
      mockFetch.mockRejectedValueOnce(new Error('Network error'))
      
      const code = `
        void setup() { pinMode(13, OUTPUT); }
        void loop() { digitalWrite(13, HIGH); }
      `
      
      const result = await webManager.compileSketch(code, 'arduino:avr:uno')
      
      expect(result.success).toBe(true)
      expect(result.output).toContain('web simulation')
    })
  })

  describe('Upload Functionality', () => {
    test('should not support direct upload', async () => {
      const result = await webManager.uploadSketch('code', 'board', 'port')
      
      expect(result.success).toBe(false)
      expect(result.error).toContain('not supported in web version')
    })
  })

  describe('Library Management', () => {
    test('should search default libraries', async () => {
      const libraries = await webManager.searchLibraries('servo')
      
      expect(libraries.length).toBeGreaterThan(0)
      expect(libraries[0].name).toBe('Servo')
      expect(libraries[0].description).toContain('servo motors')
    })

    test('should search by description', async () => {
      const libraries = await webManager.searchLibraries('LCD')
      
      expect(libraries.some(lib => lib.name === 'LiquidCrystal')).toBe(true)
    })

    test('should install libraries (mock)', async () => {
      const result = await webManager.installLibrary('NewLibrary')
      expect(result).toBe(true)
    })
  })

  describe('Core Management', () => {
    test('should return installed cores', async () => {
      const cores = await webManager.getInstalledCores()
      
      expect(cores).toHaveLength(2)
      expect(cores[0].id).toBe('arduino:avr')
      expect(cores[1].id).toBe('arduino:megaavr')
    })
  })

  describe('Export Functionality', () => {
    test('should export sketch file', async () => {
      const mockCreateElement = vi.fn(() => ({
        href: '',
        download: '',
        click: vi.fn(),
        style: { display: '' }
      }))
      
      const mockCreateObjectURL = vi.fn(() => 'blob:url')
      const mockRevokeObjectURL = vi.fn()
      
      vi.stubGlobal('document', {
        createElement: mockCreateElement,
        body: {
          appendChild: vi.fn(),
          removeChild: vi.fn()
        }
      })
      
      vi.stubGlobal('URL', {
        createObjectURL: mockCreateObjectURL,
        revokeObjectURL: mockRevokeObjectURL
      })
      
      const code = 'void setup() {}'
      await webManager.exportSketch(code, 'test.ino')
      
      expect(mockCreateElement).toHaveBeenCalledWith('a')
      expect(mockCreateObjectURL).toHaveBeenCalled()
    })
  })

  describe('Installation Verification', () => {
    test('should verify web installation', async () => {
      const verification = await webManager.verifyInstallation()
      
      expect(verification.isWorking).toBe(true)
      expect(verification.version).toBe('1.0.0-web')
      expect(verification.error).toBeUndefined()
    })
  })
})

describe('MobileArduinoManager', () => {
  let mobileManager: MobileArduinoManager

  beforeEach(() => {
    vi.stubGlobal('localStorage', mockLocalStorage)
    vi.stubGlobal('navigator', mockNavigator)
    mobileManager = new MobileArduinoManager()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  describe('Board Management', () => {
    test('should detect mobile-optimized boards', async () => {
      const boards = await mobileManager.detectBoards()
      
      expect(boards).toHaveLength(5)
      expect(boards[0]).toMatchObject({
        name: 'Arduino Uno',
        fqbn: 'arduino:avr:uno'
      })
      
      // Check mobile-specific properties
      expect(boards[0].properties?.mobile_friendly).toBe(true)
    })

    test('should get board details with mobile optimization flag', async () => {
      const boardDetails = await mobileManager.getBoardDetails('arduino:avr:uno')
      
      expect(boardDetails).toMatchObject({
        fqbn: 'arduino:avr:uno',
        name: 'Arduino Uno',
        mobile_optimized: true
      })
    })
  })

  describe('Mobile Compilation', () => {
    test('should compile code optimized for mobile', async () => {
      const code = `
        void setup() {
          pinMode(13, OUTPUT);
        }
        
        void loop() {
          digitalWrite(13, HIGH);
          delay(1000);
        }
      `
      
      const result = await mobileManager.compileSketch(code, 'arduino:avr:uno')
      
      expect(result.success).toBe(true)
      expect(result.output).toContain('Mobile compilation')
      expect(result.output).toContain('Mobile optimization applied')
      expect(result.size).toBeDefined()
    })

    test('should validate code before mobile compilation', async () => {
      const invalidCode = 'invalid code'
      
      const result = await mobileManager.compileSketch(invalidCode, 'arduino:avr:uno')
      
      expect(result.success).toBe(false)
      expect(result.error).toContain('Validation errors')
    })
  })

  describe('Project Management', () => {
    test('should save project to localStorage fallback', async () => {
      const projectData = { name: 'test', blocks: [] }
      
      const result = await mobileManager.saveProject(projectData, 'testProject')
      
      expect(result).toBe(true)
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'arduino_project_testProject',
        JSON.stringify(projectData, null, 2)
      )
    })

    test('should load project from localStorage fallback', async () => {
      const projectData = { name: 'test', blocks: [] }
      mockLocalStorage.getItem.mockReturnValue(JSON.stringify(projectData))
      
      const result = await mobileManager.loadProject('testProject')
      
      expect(result).toEqual(projectData)
      expect(mockLocalStorage.getItem).toHaveBeenCalledWith('arduino_project_testProject')
    })

    test('should list projects from localStorage', async () => {
      mockLocalStorage.length = 3
      mockLocalStorage.key.mockImplementation((index) => {
        const keys = ['arduino_project_project1', 'arduino_project_project2', 'other_key']
        return keys[index]
      })
      
      const projects = await mobileManager.listProjects()
      
      expect(projects).toEqual(['project1', 'project2'])
    })

    test('should handle project load errors gracefully', async () => {
      mockLocalStorage.getItem.mockReturnValue(null)
      
      const result = await mobileManager.loadProject('nonexistent')
      
      expect(result).toBeNull()
    })
  })

  describe('Mobile-Specific Features', () => {
    test('should handle sketch export for mobile', async () => {
      mockNavigator.share.mockResolvedValue(undefined)
      
      const result = await mobileManager.exportSketch('void setup() {}', 'test.ino')
      
      expect(result).toBe(true)
      expect(mockNavigator.share).toHaveBeenCalled()
    })

    test('should handle project sharing', async () => {
      const projectData = { name: 'test', blocks: [] }
      mockNavigator.share.mockResolvedValue(undefined)
      
      const result = await mobileManager.shareProject(projectData, 'testProject')
      
      expect(result).toBe(true)
      expect(mockNavigator.share).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'ArduBlocks Project',
          text: 'Sharing ArduBlocks project: testProject'
        })
      )
    })

    test('should handle sharing failures gracefully', async () => {
      mockNavigator.share.mockRejectedValue(new Error('Share failed'))
      
      const result = await mobileManager.shareProject({}, 'test')
      
      expect(result).toBe(false)
    })
  })

  describe('Upload Restrictions', () => {
    test('should not support direct upload on mobile', async () => {
      const result = await mobileManager.uploadSketch('code', 'board', 'port')
      
      expect(result.success).toBe(false)
      expect(result.error).toContain('not supported on mobile')
    })
  })

  describe('Library Management', () => {
    test('should search mobile-optimized libraries', async () => {
      const libraries = await mobileManager.searchLibraries('servo')
      
      expect(libraries.length).toBeGreaterThan(0)
      expect(libraries[0].name).toBe('Servo')
      expect(libraries[0].description).toContain('mobile')
    })

    test('should install libraries with mobile optimization', async () => {
      const result = await mobileManager.installLibrary('NewLibrary')
      
      expect(result).toBe(true)
      
      // Should add to available libraries
      const libraries = await mobileManager.searchLibraries('NewLibrary')
      expect(libraries.some(lib => lib.name === 'NewLibrary')).toBe(true)
    })
  })

  describe('Capacitor Integration', () => {
    test('should handle Capacitor filesystem when available', async () => {
      // Mock Capacitor environment
      vi.stubGlobal('window', { Capacitor: { platform: 'ios' } })
      
      // Mock dynamic import
      vi.doMock('@capacitor/filesystem', () => ({
        Filesystem: mockCapacitorFilesystem
      }))
      
      const newManager = new MobileArduinoManager()
      
      // Should attempt to use Capacitor filesystem
      expect(newManager).toBeDefined()
    })
  })

  describe('Installation Verification', () => {
    test('should verify mobile installation', async () => {
      const verification = await mobileManager.verifyInstallation()
      
      expect(verification.isWorking).toBe(true)
      expect(verification.version).toBe('1.0.0-mobile')
      expect(verification.error).toBeUndefined()
    })
  })

  describe('Error Handling', () => {
    test('should handle filesystem errors gracefully', async () => {
      mockLocalStorage.setItem.mockImplementation(() => {
        throw new Error('Storage full')
      })
      
      const result = await mobileManager.saveProject({}, 'test')
      
      expect(result).toBe(false)
    })

    test('should handle compilation errors appropriately', async () => {
      const invalidCode = ''
      
      const result = await mobileManager.compileSketch(invalidCode, 'arduino:avr:uno')
      
      expect(result.success).toBe(false)
      expect(result.error).toBeDefined()
    })
  })
})