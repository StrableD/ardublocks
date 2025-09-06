import { describe, it, expect, beforeEach, afterEach, vi, Mock } from 'vitest'
import { ScratchBlocksManager } from '@/renderer/blockly/ScratchBlocksManager'

// Mock Scratch Blocks module
vi.mock('scratch-blocks/shim/vertical', () => ({
  default: {
    inject: vi.fn(),
    Blocks: {},
    JavaScript: {},
    getMainWorkspace: vi.fn(),
    svgResize: vi.fn(),
    addChangeListener: vi.fn(),
    removeChangeListener: vi.fn()
  }
}))

// Mock Arduino blocks and generators
vi.mock('@/renderer/blockly/blocks/ScratchArduinoBlocks', () => ({
  registerScratchArduinoBlocks: vi.fn(),
  getScratchArduinoToolbox: vi.fn(() => '<xml></xml>')
}))

vi.mock('@/renderer/blockly/generators/ScratchArduinoGenerator', () => ({
  arduinoGenerator: {
    workspaceToCode: vi.fn(() => '// Generated Arduino code')
  }
}))

/**
 * Unit tests for ScratchBlocksManager
 * Tests the Scratch Blocks integration and workspace management
 */

describe('ScratchBlocksManager', () => {
  let scratchBlocksManager: ScratchBlocksManager
  let mockBlocklyDiv: HTMLElement
  let mockWorkspace: any

  beforeEach(() => {
    // Create mock DOM elements
    mockBlocklyDiv = document.createElement('div')
    mockBlocklyDiv.id = 'blocklyDiv'
    document.body.appendChild(mockBlocklyDiv)

    // Mock workspace
    mockWorkspace = {
      getAllBlocks: vi.fn(() => []),
      getBlocksByType: vi.fn(() => []),
      addChangeListener: vi.fn(),
      removeChangeListener: vi.fn(),
      clear: vi.fn(),
      dispose: vi.fn(),
      getTopBlocks: vi.fn(() => []),
      newBlock: vi.fn(),
      render: vi.fn(),
      setScale: vi.fn(),
      zoom: vi.fn(),
      scrollCenter: vi.fn(),
      highlightBlock: vi.fn(),
      traceOn: vi.fn(),
      getVariable: vi.fn(),
      createVariable: vi.fn(),
      deleteVariableById: vi.fn(),
      getAllVariables: vi.fn(() => [])
    }

    // Reset all mocks
    vi.clearAllMocks()
    
    scratchBlocksManager = new ScratchBlocksManager()
  })

  afterEach(() => {
    // Clean up DOM
    if (mockBlocklyDiv.parentNode) {
      mockBlocklyDiv.parentNode.removeChild(mockBlocklyDiv)
    }
    
    // Clean up manager
    if (scratchBlocksManager) {
      scratchBlocksManager.dispose()
    }
  })

  describe('Initialization', () => {
    it('should initialize successfully with valid DOM element', async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      ScratchBlocks.default.inject = vi.fn().mockReturnValue(mockWorkspace)

      await expect(scratchBlocksManager.initialize()).resolves.not.toThrow()
      
      expect(ScratchBlocks.default.inject).toHaveBeenCalledWith(
        mockBlocklyDiv,
        expect.objectContaining({
          toolbox: expect.any(String),
          collapse: true,
          comments: true,
          disable: true,
          maxBlocks: Infinity,
          trashcan: true
        })
      )
    })

    it('should throw error when blocklyDiv is not found', async () => {
      // Remove the mock div
      document.body.removeChild(mockBlocklyDiv)

      await expect(scratchBlocksManager.initialize()).rejects.toThrow(
        'Blockly container not found'
      )
    })

    it('should register Arduino blocks during initialization', async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      ScratchBlocks.default.inject = vi.fn().mockReturnValue(mockWorkspace)
      
      const { registerScratchArduinoBlocks } = await import('@/renderer/blockly/blocks/ScratchArduinoBlocks')

      await scratchBlocksManager.initialize()

      expect(registerScratchArduinoBlocks).toHaveBeenCalled()
    })

    it('should set up toolbox with Arduino blocks', async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      ScratchBlocks.default.inject = vi.fn().mockReturnValue(mockWorkspace)
      
      const { getScratchArduinoToolbox } = await import('@/renderer/blockly/blocks/ScratchArduinoBlocks')

      await scratchBlocksManager.initialize()

      expect(getScratchArduinoToolbox).toHaveBeenCalled()
    })
  })

  describe('Workspace Management', () => {
    beforeEach(async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      ScratchBlocks.default.inject = vi.fn().mockReturnValue(mockWorkspace)
      
      await scratchBlocksManager.initialize()
    })

    it('should return workspace instance', () => {
      const workspace = scratchBlocksManager.getWorkspace()
      expect(workspace).toBe(mockWorkspace)
    })

    it('should clear workspace', () => {
      scratchBlocksManager.clearWorkspace()
      expect(mockWorkspace.clear).toHaveBeenCalled()
    })

    it('should handle workspace resize', () => {
      const ScratchBlocks = require('scratch-blocks/shim/vertical').default
      
      scratchBlocksManager.resize()
      expect(ScratchBlocks.svgResize).toHaveBeenCalledWith(mockWorkspace)
    })

    it('should add change listener', () => {
      const mockListener = vi.fn()
      
      scratchBlocksManager.addChangeListener(mockListener)
      expect(mockWorkspace.addChangeListener).toHaveBeenCalledWith(mockListener)
    })

    it('should remove change listener', () => {
      const mockListener = vi.fn()
      
      scratchBlocksManager.removeChangeListener(mockListener)
      expect(mockWorkspace.removeChangeListener).toHaveBeenCalledWith(mockListener)
    })
  })

  describe('Block Operations', () => {
    beforeEach(async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      ScratchBlocks.default.inject = vi.fn().mockReturnValue(mockWorkspace)
      
      await scratchBlocksManager.initialize()
    })

    it('should get all blocks from workspace', () => {
      const mockBlocks = [{ type: 'arduino_setup' }, { type: 'arduino_loop' }]
      mockWorkspace.getAllBlocks.mockReturnValue(mockBlocks)

      const blocks = scratchBlocksManager.getAllBlocks()
      expect(blocks).toBe(mockBlocks)
      expect(mockWorkspace.getAllBlocks).toHaveBeenCalled()
    })

    it('should get blocks by type', () => {
      const mockPinBlocks = [{ type: 'arduino_pin_variable' }]
      mockWorkspace.getBlocksByType.mockReturnValue(mockPinBlocks)

      const blocks = scratchBlocksManager.getBlocksByType('arduino_pin_variable')
      expect(blocks).toBe(mockPinBlocks)
      expect(mockWorkspace.getBlocksByType).toHaveBeenCalledWith('arduino_pin_variable')
    })

    it('should get top-level blocks', () => {
      const mockTopBlocks = [{ type: 'arduino_setup' }, { type: 'arduino_loop' }]
      mockWorkspace.getTopBlocks.mockReturnValue(mockTopBlocks)

      const blocks = scratchBlocksManager.getTopBlocks()
      expect(blocks).toBe(mockTopBlocks)
      expect(mockWorkspace.getTopBlocks).toHaveBeenCalled()
    })

    it('should create new block', () => {
      const mockBlock = { type: 'arduino_digital_write' }
      mockWorkspace.newBlock.mockReturnValue(mockBlock)

      const block = scratchBlocksManager.createBlock('arduino_digital_write')
      expect(block).toBe(mockBlock)
      expect(mockWorkspace.newBlock).toHaveBeenCalledWith('arduino_digital_write')
    })

    it('should highlight block', () => {
      const blockId = 'block_123'
      
      scratchBlocksManager.highlightBlock(blockId)
      expect(mockWorkspace.highlightBlock).toHaveBeenCalledWith(blockId)
    })
  })

  describe('Code Generation', () => {
    beforeEach(async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      ScratchBlocks.default.inject = vi.fn().mockReturnValue(mockWorkspace)
      
      await scratchBlocksManager.initialize()
    })

    it('should generate Arduino code from workspace', () => {
      const { arduinoGenerator } = require('@/renderer/blockly/generators/ScratchArduinoGenerator')
      const expectedCode = '// Generated Arduino code'
      arduinoGenerator.workspaceToCode.mockReturnValue(expectedCode)

      const code = scratchBlocksManager.generateCode()
      
      expect(code).toBe(expectedCode)
      expect(arduinoGenerator.workspaceToCode).toHaveBeenCalledWith(mockWorkspace)
    })

    it('should handle code generation errors gracefully', () => {
      const { arduinoGenerator } = require('@/renderer/blockly/generators/ScratchArduinoGenerator')
      arduinoGenerator.workspaceToCode.mockImplementation(() => {
        throw new Error('Code generation failed')
      })

      expect(() => scratchBlocksManager.generateCode()).toThrow('Code generation failed')
    })

    it('should generate code with PIN variables', () => {
      const { arduinoGenerator } = require('@/renderer/blockly/generators/ScratchArduinoGenerator')
      
      // Mock blocks that use PIN variables
      const mockBlocks = [
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('ledPin')
            .mockReturnValueOnce('13')
        }
      ]
      mockWorkspace.getBlocksByType.mockReturnValue(mockBlocks)
      
      const expectedCode = `const int ledPin = 13;

void setup() {
  // Setup code here
}

void loop() {
  // Loop code here
}`
      
      arduinoGenerator.workspaceToCode.mockReturnValue(expectedCode)

      const code = scratchBlocksManager.generateCode()
      expect(code).toContain('const int ledPin = 13;')
    })
  })

  describe('Variable Management', () => {
    beforeEach(async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      ScratchBlocks.default.inject = vi.fn().mockReturnValue(mockWorkspace)
      
      await scratchBlocksManager.initialize()
    })

    it('should create variable in workspace', () => {
      const mockVariable = { name: 'myVariable', id: 'var_123' }
      mockWorkspace.createVariable.mockReturnValue(mockVariable)

      const variable = scratchBlocksManager.createVariable('myVariable')
      expect(variable).toBe(mockVariable)
      expect(mockWorkspace.createVariable).toHaveBeenCalledWith('myVariable')
    })

    it('should get all variables from workspace', () => {
      const mockVariables = [
        { name: 'var1', id: 'var_1' },
        { name: 'var2', id: 'var_2' }
      ]
      mockWorkspace.getAllVariables.mockReturnValue(mockVariables)

      const variables = scratchBlocksManager.getAllVariables()
      expect(variables).toBe(mockVariables)
      expect(mockWorkspace.getAllVariables).toHaveBeenCalled()
    })

    it('should delete variable by id', () => {
      const variableId = 'var_123'
      
      scratchBlocksManager.deleteVariable(variableId)
      expect(mockWorkspace.deleteVariableById).toHaveBeenCalledWith(variableId)
    })
  })

  describe('Workspace State', () => {
    beforeEach(async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      ScratchBlocks.default.inject = vi.fn().mockReturnValue(mockWorkspace)
      
      await scratchBlocksManager.initialize()
    })

    it('should get workspace as XML', () => {
      const mockXml = '<xml><block type="arduino_setup"></block></xml>'
      const ScratchBlocks = require('scratch-blocks/shim/vertical').default
      ScratchBlocks.Xml = {
        workspaceToDom: vi.fn().mockReturnValue({ outerHTML: mockXml }),
        domToText: vi.fn().mockReturnValue(mockXml)
      }

      const xml = scratchBlocksManager.getWorkspaceXml()
      expect(xml).toBe(mockXml)
    })

    it('should load workspace from XML', () => {
      const xmlString = '<xml><block type="arduino_setup"></block></xml>'
      const ScratchBlocks = require('scratch-blocks/shim/vertical').default
      const mockDom = { nodeName: 'xml' }
      
      ScratchBlocks.Xml = {
        textToDom: vi.fn().mockReturnValue(mockDom),
        domToWorkspace: vi.fn()
      }

      scratchBlocksManager.loadWorkspaceXml(xmlString)
      
      expect(ScratchBlocks.Xml.textToDom).toHaveBeenCalledWith(xmlString)
      expect(ScratchBlocks.Xml.domToWorkspace).toHaveBeenCalledWith(mockDom, mockWorkspace)
    })

    it('should handle invalid XML gracefully', () => {
      const invalidXml = '<invalid><xml>'
      const ScratchBlocks = require('scratch-blocks/shim/vertical').default
      
      ScratchBlocks.Xml = {
        textToDom: vi.fn().mockImplementation(() => {
          throw new Error('Invalid XML')
        })
      }

      expect(() => scratchBlocksManager.loadWorkspaceXml(invalidXml)).toThrow('Invalid XML')
    })
  })

  describe('Cleanup and Disposal', () => {
    beforeEach(async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      ScratchBlocks.default.inject = vi.fn().mockReturnValue(mockWorkspace)
      
      await scratchBlocksManager.initialize()
    })

    it('should dispose workspace properly', () => {
      scratchBlocksManager.dispose()
      expect(mockWorkspace.dispose).toHaveBeenCalled()
    })

    it('should handle multiple dispose calls safely', () => {
      scratchBlocksManager.dispose()
      scratchBlocksManager.dispose() // Should not throw
      
      expect(mockWorkspace.dispose).toHaveBeenCalledTimes(1)
    })

    it('should remove change listeners on dispose', () => {
      const mockListener = vi.fn()
      scratchBlocksManager.addChangeListener(mockListener)
      
      scratchBlocksManager.dispose()
      
      expect(mockWorkspace.removeChangeListener).toHaveBeenCalledWith(mockListener)
    })
  })

  describe('Error Handling', () => {
    it('should handle workspace injection failures', async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      ScratchBlocks.default.inject = vi.fn().mockImplementation(() => {
        throw new Error('Injection failed')
      })

      await expect(scratchBlocksManager.initialize()).rejects.toThrow('Injection failed')
    })

    it('should handle missing workspace methods gracefully', async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      const incompleteWorkspace = {
        // Missing some methods
        addChangeListener: vi.fn()
      }
      ScratchBlocks.default.inject = vi.fn().mockReturnValue(incompleteWorkspace)

      await scratchBlocksManager.initialize()
      
      // Should handle missing methods without crashing
      expect(() => scratchBlocksManager.getAllBlocks()).not.toThrow()
    })
  })

  describe('Integration with PIN Variable System', () => {
    beforeEach(async () => {
      const ScratchBlocks = await import('scratch-blocks/shim/vertical')
      ScratchBlocks.default.inject = vi.fn().mockReturnValue(mockWorkspace)
      
      await scratchBlocksManager.initialize()
    })

    it('should extract PIN variables from workspace', () => {
      const mockPinBlocks = [
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('ledPin')
            .mockReturnValueOnce('13')
        },
        {
          type: 'arduino_pin_variable', 
          getFieldValue: vi.fn()
            .mockReturnValueOnce('buttonPin')
            .mockReturnValueOnce('2')
        }
      ]
      
      mockWorkspace.getBlocksByType.mockReturnValue(mockPinBlocks)

      const pinVariables = scratchBlocksManager.extractPinVariables()
      
      expect(pinVariables.size).toBe(2)
      expect(pinVariables.get('ledPin')).toBe(13)
      expect(pinVariables.get('buttonPin')).toBe(2)
    })

    it('should track PIN usage in blocks', () => {
      const mockBlocks = [
        {
          type: 'arduino_digital_write',
          getFieldValue: vi.fn().mockReturnValue('13')
        },
        {
          type: 'arduino_analog_write',
          getFieldValue: vi.fn().mockReturnValue('9')
        }
      ]
      
      mockWorkspace.getAllBlocks.mockReturnValue(mockBlocks)

      const usedPins = scratchBlocksManager.getUsedPins()
      
      expect(usedPins).toContain(13)
      expect(usedPins).toContain(9)
    })
  })
})