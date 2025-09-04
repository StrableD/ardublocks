import { BlocklyManager } from '../../src/renderer/blockly/BlocklyManager'

// Mock Blockly
const mockBlockly = {
  WorkspaceSvg: {
    prototype: {
      clear: jest.fn(),
      dispose: jest.fn(),
      getAllBlocks: jest.fn(() => []),
      getAudioManager: jest.fn(() => ({ setEnabled: jest.fn() })),
      addChangeListener: jest.fn(),
      removeChangeListener: jest.fn(),
      getVariablesOfType: jest.fn(() => [])
    }
  },
  inject: jest.fn(() => ({
    clear: jest.fn(),
    dispose: jest.fn(),
    getAllBlocks: jest.fn(() => []),
    getAudioManager: jest.fn(() => ({ setEnabled: jest.fn() })),
    addChangeListener: jest.fn(),
    removeChangeListener: jest.fn(),
    getVariablesOfType: jest.fn(() => [])
  })),
  Xml: {
    workspaceToDom: jest.fn(() => ({ outerHTML: '<xml></xml>' })),
    domToWorkspace: jest.fn()
  }
}

jest.mock('blockly', () => mockBlockly)

describe('BlocklyManager', () => {
  let blocklyManager: BlocklyManager

  beforeEach(() => {
    blocklyManager = new BlocklyManager()
    document.body.innerHTML = '<div id="blocklyDiv"></div>'
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('Initialization', () => {
    test('should initialize Blockly workspace', async () => {
      await blocklyManager.initialize()
      expect(mockBlockly.inject).toHaveBeenCalled()
    })

    test('should throw error if blocklyDiv not found', async () => {
      document.body.innerHTML = ''
      await expect(blocklyManager.initialize()).rejects.toThrow('Blockly container not found')
    })

    test('should register change listeners', async () => {
      const mockWorkspace = mockBlockly.inject()
      await blocklyManager.initialize()
      expect(mockWorkspace.addChangeListener).toHaveBeenCalled()
    })
  })

  describe('Code Generation', () => {
    beforeEach(async () => {
      await blocklyManager.initialize()
    })

    test('should generate Arduino code', () => {
      const code = blocklyManager.generateArduinoCode()
      expect(typeof code).toBe('string')
    })

    test('should handle empty workspace', () => {
      const code = blocklyManager.generateArduinoCode()
      expect(code).toContain('void setup()')
      expect(code).toContain('void loop()')
    })
  })

  describe('Workspace Management', () => {
    beforeEach(async () => {
      await blocklyManager.initialize()
    })

    test('should clear workspace', () => {
      const mockWorkspace = mockBlockly.inject()
      blocklyManager.clearWorkspace()
      expect(mockWorkspace.clear).toHaveBeenCalled()
    })

    test('should export workspace XML', () => {
      const xml = blocklyManager.exportWorkspace()
      expect(typeof xml).toBe('string')
      expect(xml).toContain('<xml>')
    })

    test('should import workspace XML', () => {
      const mockWorkspace = mockBlockly.inject()
      const xmlString = '<xml><block type="arduino_setup"></block></xml>'
      
      blocklyManager.importWorkspace(xmlString)
      expect(mockBlockly.Xml.domToWorkspace).toHaveBeenCalled()
    })
  })

  describe('Settings', () => {
    beforeEach(async () => {
      await blocklyManager.initialize()
    })

    test('should enable/disable sounds', () => {
      blocklyManager.setSounds(true)
      blocklyManager.setSounds(false)
      // Should not throw errors
    })

    test('should get workspace statistics', () => {
      const stats = blocklyManager.getWorkspaceStats()
      expect(stats).toHaveProperty('blocks')
      expect(stats).toHaveProperty('connections')
    })
  })

  describe('Error Handling', () => {
    test('should handle initialization errors gracefully', async () => {
      mockBlockly.inject.mockImplementationOnce(() => {
        throw new Error('Injection failed')
      })
      
      await expect(blocklyManager.initialize()).rejects.toThrow('Injection failed')
    })

    test('should handle missing workspace in operations', () => {
      // Without initialization, workspace should be null
      expect(() => blocklyManager.clearWorkspace()).not.toThrow()
      expect(() => blocklyManager.setSounds(true)).not.toThrow()
    })
  })
})
