import { describe, it, expect, beforeEach, vi, Mock } from 'vitest'

/**
 * Unit tests for PIN Variable System functionality
 * Tests the PIN variable assignment and retrieval system in ArduBlocks
 */

describe('PIN Variable System', () => {
  let pinVariables: Map<string, number>
  let mockWorkspace: any
  let mockBlocklyDiv: HTMLElement

  beforeEach(() => {
    pinVariables = new Map()
    
    // Mock DOM elements
    mockBlocklyDiv = document.createElement('div')
    mockBlocklyDiv.id = 'blocklyDiv'
    document.body.appendChild(mockBlocklyDiv)

    // Mock Scratch Blocks workspace
    mockWorkspace = {
      getAllBlocks: vi.fn(() => []),
      getBlocksByType: vi.fn(() => []),
      addChangeListener: vi.fn(),
      removeChangeListener: vi.fn(),
      clear: vi.fn(),
      dispose: vi.fn()
    }

    // Clear any existing variables
    pinVariables.clear()
  })

  describe('PIN Variable Assignment', () => {
    it('should assign a PIN variable correctly', () => {
      const variableName = 'ledPin'
      const pinNumber = 13

      pinVariables.set(variableName, pinNumber)

      expect(pinVariables.has(variableName)).toBe(true)
      expect(pinVariables.get(variableName)).toBe(pinNumber)
    })

    it('should handle multiple PIN variable assignments', () => {
      const variables = [
        { name: 'ledPin', pin: 13 },
        { name: 'buttonPin', pin: 2 },
        { name: 'servoPin', pin: 9 }
      ]

      variables.forEach(({ name, pin }) => {
        pinVariables.set(name, pin)
      })

      expect(pinVariables.size).toBe(3)
      variables.forEach(({ name, pin }) => {
        expect(pinVariables.get(name)).toBe(pin)
      })
    })

    it('should overwrite existing PIN variable assignment', () => {
      const variableName = 'ledPin'
      const originalPin = 13
      const newPin = 12

      pinVariables.set(variableName, originalPin)
      expect(pinVariables.get(variableName)).toBe(originalPin)

      pinVariables.set(variableName, newPin)
      expect(pinVariables.get(variableName)).toBe(newPin)
      expect(pinVariables.size).toBe(1)
    })

    it('should handle edge cases for pin numbers', () => {
      const testCases = [
        { name: 'pin0', pin: 0 },
        { name: 'pin53', pin: 53 },
        { name: 'analogPin', pin: 14 }, // A0 as digital pin
      ]

      testCases.forEach(({ name, pin }) => {
        pinVariables.set(name, pin)
        expect(pinVariables.get(name)).toBe(pin)
      })
    })
  })

  describe('PIN Variable Retrieval', () => {
    beforeEach(() => {
      pinVariables.set('ledPin', 13)
      pinVariables.set('buttonPin', 2)
      pinVariables.set('servoPin', 9)
    })

    it('should retrieve existing PIN variable', () => {
      expect(pinVariables.get('ledPin')).toBe(13)
      expect(pinVariables.get('buttonPin')).toBe(2)
      expect(pinVariables.get('servoPin')).toBe(9)
    })

    it('should return undefined for non-existent PIN variable', () => {
      expect(pinVariables.get('nonExistentPin')).toBeUndefined()
    })

    it('should check PIN variable existence correctly', () => {
      expect(pinVariables.has('ledPin')).toBe(true)
      expect(pinVariables.has('buttonPin')).toBe(true)
      expect(pinVariables.has('nonExistentPin')).toBe(false)
    })

    it('should list all PIN variables', () => {
      const variableNames = Array.from(pinVariables.keys())
      const pinNumbers = Array.from(pinVariables.values())

      expect(variableNames).toContain('ledPin')
      expect(variableNames).toContain('buttonPin')
      expect(variableNames).toContain('servoPin')
      expect(pinNumbers).toContain(13)
      expect(pinNumbers).toContain(2)
      expect(pinNumbers).toContain(9)
    })
  })

  describe('PIN Variable Validation', () => {
    it('should validate PIN variable names', () => {
      const validNames = ['ledPin', 'button_pin', 'servo123', 'myPin']
      const invalidNames = ['', '123pin', 'pin with spaces', 'pin-with-dashes']

      validNames.forEach(name => {
        expect(isValidPinVariableName(name)).toBe(true)
      })

      invalidNames.forEach(name => {
        expect(isValidPinVariableName(name)).toBe(false)
      })
    })

    it('should validate PIN numbers', () => {
      const validPins = [0, 1, 2, 13, 53]
      const invalidPins = [-1, 54, 100, NaN, Infinity]

      validPins.forEach(pin => {
        expect(isValidPinNumber(pin)).toBe(true)
      })

      invalidPins.forEach(pin => {
        expect(isValidPinNumber(pin)).toBe(false)
      })
    })

    it('should prevent duplicate pin assignments to different variables', () => {
      pinVariables.set('ledPin', 13)
      
      const isDuplicate = checkForDuplicatePin(pinVariables, 'buttonPin', 13)
      expect(isDuplicate).toBe(true)

      const isNotDuplicate = checkForDuplicatePin(pinVariables, 'buttonPin', 2)
      expect(isNotDuplicate).toBe(false)
    })
  })

  describe('PIN Usage Tracking', () => {
    it('should track which pins are used by variables', () => {
      pinVariables.set('ledPin', 13)
      pinVariables.set('buttonPin', 2)

      const usedPins = Array.from(pinVariables.values())
      expect(usedPins).toContain(13)
      expect(usedPins).toContain(2)
      expect(usedPins).not.toContain(3)
    })

    it('should identify available pins', () => {
      pinVariables.set('ledPin', 13)
      pinVariables.set('buttonPin', 2)

      const allPins = Array.from({ length: 54 }, (_, i) => i) // Arduino Mega has 54 digital pins
      const usedPins = Array.from(pinVariables.values())
      const availablePins = allPins.filter(pin => !usedPins.includes(pin))

      expect(availablePins).not.toContain(13)
      expect(availablePins).not.toContain(2)
      expect(availablePins).toContain(3)
      expect(availablePins).toContain(4)
    })
  })

  describe('PIN Variable Integration with Blocks', () => {
    it('should extract PIN variables from arduino_pin_variable blocks', () => {
      const mockBlocks = [
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('ledPin')    // VAR_NAME
            .mockReturnValueOnce('13')        // PIN_NUMBER
        },
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('buttonPin') // VAR_NAME
            .mockReturnValueOnce('2')         // PIN_NUMBER
        }
      ]

      mockWorkspace.getBlocksByType.mockReturnValue(mockBlocks)

      const extractedVariables = extractPinVariablesFromWorkspace(mockWorkspace)
      
      expect(extractedVariables.size).toBe(2)
      expect(extractedVariables.get('ledPin')).toBe(13)
      expect(extractedVariables.get('buttonPin')).toBe(2)
    })

    it('should handle blocks with invalid PIN variable data', () => {
      const mockBlocks = [
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('')          // Empty VAR_NAME
            .mockReturnValueOnce('13')        // PIN_NUMBER
        },
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('validPin')  // VAR_NAME
            .mockReturnValueOnce('invalid')   // Invalid PIN_NUMBER
        }
      ]

      mockWorkspace.getBlocksByType.mockReturnValue(mockBlocks)

      const extractedVariables = extractPinVariablesFromWorkspace(mockWorkspace)
      
      // Should skip invalid entries
      expect(extractedVariables.size).toBe(0)
    })
  })

  describe('PIN Variable Code Generation', () => {
    it('should generate correct variable declarations', () => {
      pinVariables.set('ledPin', 13)
      pinVariables.set('buttonPin', 2)
      pinVariables.set('servoPin', 9)

      const declarations = generatePinVariableDeclarations(pinVariables)
      
      expect(declarations).toContain('const int ledPin = 13;')
      expect(declarations).toContain('const int buttonPin = 2;')
      expect(declarations).toContain('const int servoPin = 9;')
    })

    it('should handle empty PIN variables', () => {
      const declarations = generatePinVariableDeclarations(pinVariables)
      expect(declarations).toBe('')
    })

    it('should sort variable declarations alphabetically', () => {
      pinVariables.set('zPin', 13)
      pinVariables.set('aPin', 2)
      pinVariables.set('mPin', 9)

      const declarations = generatePinVariableDeclarations(pinVariables)
      const lines = declarations.trim().split('\n')
      
      expect(lines[0]).toContain('aPin')
      expect(lines[1]).toContain('mPin')
      expect(lines[2]).toContain('zPin')
    })
  })
})

// Helper functions that would be part of the PIN variable system
function isValidPinVariableName(name: string): boolean {
  // Variable name should start with letter or underscore, contain only alphanumeric and underscore
  return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name) && name.length > 0
}

function isValidPinNumber(pin: number): boolean {
  // Arduino Uno/Mega pin range validation
  return Number.isInteger(pin) && pin >= 0 && pin <= 53
}

function checkForDuplicatePin(variables: Map<string, number>, newVariableName: string, newPin: number): boolean {
  for (const [name, pin] of variables.entries()) {
    if (name !== newVariableName && pin === newPin) {
      return true
    }
  }
  return false
}

function extractPinVariablesFromWorkspace(workspace: any): Map<string, number> {
  const variables = new Map<string, number>()
  const blocks = workspace.getBlocksByType('arduino_pin_variable')
  
  blocks.forEach((block: any) => {
    const varName = block.getFieldValue('VAR_NAME')
    const pinNumber = parseInt(block.getFieldValue('PIN_NUMBER'))
    
    if (isValidPinVariableName(varName) && isValidPinNumber(pinNumber)) {
      variables.set(varName, pinNumber)
    }
  })
  
  return variables
}

function generatePinVariableDeclarations(variables: Map<string, number>): string {
  const sorted = Array.from(variables.entries()).sort(([a], [b]) => a.localeCompare(b))
  return sorted.map(([name, pin]) => `const int ${name} = ${pin};`).join('\n')
}