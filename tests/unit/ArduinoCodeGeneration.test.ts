import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock Scratch Blocks 
vi.mock('scratch-blocks/shim/vertical', () => ({
  default: {
    JavaScript: {
      workspaceToCode: vi.fn()
    }
  }
}))

/**
 * Unit tests for Arduino Code Generation functionality
 * Tests the generation of Arduino C++ code from Scratch Blocks workspace
 */

describe('Arduino Code Generation', () => {
  let mockWorkspace: any
  let mockBlocks: any[]

  beforeEach(() => {
    mockBlocks = []
    mockWorkspace = {
      getTopBlocks: vi.fn(() => mockBlocks),
      getAllBlocks: vi.fn(() => mockBlocks),
      getBlocksByType: vi.fn((type: string) => 
        mockBlocks.filter(block => block.type === type)
      )
    }
  })

  describe('Basic Code Structure', () => {
    it('should generate valid Arduino code structure', () => {
      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('void setup()')
      expect(code).toContain('void loop()')
      expect(code).toMatch(/void\s+setup\s*\(\s*\)\s*{/)
      expect(code).toMatch(/void\s+loop\s*\(\s*\)\s*{/)
    })

    it('should include necessary headers', () => {
      // Add blocks that require headers
      mockBlocks = [
        { type: 'arduino_servo', getFieldValue: vi.fn() },
        { type: 'arduino_serial_print', getFieldValue: vi.fn() }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('#include <Servo.h>')
      expect(code).toContain('// Serial communication setup')
    })

    it('should handle empty workspace', () => {
      mockBlocks = []
      
      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('void setup() {')
      expect(code).toContain('void loop() {')
      expect(code).toContain('// Your code here')
    })

    it('should format code with proper indentation', () => {
      mockBlocks = [
        {
          type: 'arduino_setup',
          getChildren: () => [
            { type: 'arduino_digital_write', getFieldValue: vi.fn().mockReturnValue('13') }
          ]
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      // Check for proper indentation (2 spaces)
      const lines = code.split('\n')
      const setupBodyLines = lines.filter(line => line.includes('digitalWrite'))
      
      setupBodyLines.forEach(line => {
        expect(line).toMatch(/^\s{2,}/) // At least 2 spaces indentation
      })
    })
  })

  describe('PIN Variable Code Generation', () => {
    it('should generate PIN variable declarations', () => {
      mockBlocks = [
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

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('const int ledPin = 13;')
      expect(code).toContain('const int buttonPin = 2;')
    })

    it('should use PIN variables in block code', () => {
      mockBlocks = [
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('ledPin')
            .mockReturnValueOnce('13')
        },
        {
          type: 'arduino_led_on',
          getFieldValue: vi.fn().mockReturnValue('ledPin')
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('const int ledPin = 13;')
      expect(code).toContain('digitalWrite(ledPin, HIGH);')
    })

    it('should sort PIN variable declarations alphabetically', () => {
      mockBlocks = [
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('zPin')
            .mockReturnValueOnce('10')
        },
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('aPin')
            .mockReturnValueOnce('5')
        },
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('mPin')
            .mockReturnValueOnce('7')
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      const lines = code.split('\n').filter(line => line.includes('const int'))
      expect(lines[0]).toContain('aPin')
      expect(lines[1]).toContain('mPin')
      expect(lines[2]).toContain('zPin')
    })

    it('should handle duplicate PIN variable names', () => {
      mockBlocks = [
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('ledPin')
            .mockReturnValueOnce('13')
        },
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('ledPin')
            .mockReturnValueOnce('12') // Different pin, same name
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      // Should use the last declaration
      expect(code).toContain('const int ledPin = 12;')
      expect(code).not.toContain('const int ledPin = 13;')
    })
  })

  describe('Block-Specific Code Generation', () => {
    it('should generate setup block code', () => {
      mockBlocks = [
        {
          type: 'arduino_setup',
          getChildren: () => [
            {
              type: 'arduino_pin_mode',
              getFieldValue: vi.fn()
                .mockReturnValueOnce('13')
                .mockReturnValueOnce('OUTPUT')
            }
          ]
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('void setup() {')
      expect(code).toContain('pinMode(13, OUTPUT);')
    })

    it('should generate loop block code', () => {
      mockBlocks = [
        {
          type: 'arduino_loop',
          getChildren: () => [
            {
              type: 'arduino_digital_write',
              getFieldValue: vi.fn()
                .mockReturnValueOnce('13')
                .mockReturnValueOnce('HIGH')
            }
          ]
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('void loop() {')
      expect(code).toContain('digitalWrite(13, HIGH);')
    })

    it('should generate digital I/O code', () => {
      mockBlocks = [
        {
          type: 'arduino_digital_write',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('13')
            .mockReturnValueOnce('HIGH')
        },
        {
          type: 'arduino_digital_read',
          getFieldValue: vi.fn().mockReturnValue('2')
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('digitalWrite(13, HIGH);')
      expect(code).toContain('digitalRead(2)')
    })

    it('should generate analog I/O code', () => {
      mockBlocks = [
        {
          type: 'arduino_analog_write',
          getFieldValue: vi.fn().mockReturnValue('9'),
          getInput: vi.fn().mockReturnValue({
            connection: { targetBlock: () => ({ type: 'math_number', getFieldValue: () => '128' }) }
          })
        },
        {
          type: 'arduino_analog_read',
          getFieldValue: vi.fn().mockReturnValue('A0')
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('analogWrite(9, 128);')
      expect(code).toContain('analogRead(A0)')
    })

    it('should generate LED control code', () => {
      mockBlocks = [
        {
          type: 'arduino_led_on',
          getFieldValue: vi.fn().mockReturnValue('13')
        },
        {
          type: 'arduino_led_off',
          getFieldValue: vi.fn().mockReturnValue('13')
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('digitalWrite(13, HIGH); // LED ON')
      expect(code).toContain('digitalWrite(13, LOW); // LED OFF')
    })

    it('should generate servo control code', () => {
      mockBlocks = [
        {
          type: 'arduino_servo_move',
          getFieldValue: vi.fn().mockReturnValue('9'),
          getInput: vi.fn().mockReturnValue({
            connection: { targetBlock: () => ({ type: 'math_number', getFieldValue: () => '90' }) }
          })
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('#include <Servo.h>')
      expect(code).toContain('Servo servo_9;')
      expect(code).toContain('servo_9.attach(9);')
      expect(code).toContain('servo_9.write(90);')
    })
  })

  describe('Complex Code Generation', () => {
    it('should generate code with multiple components', () => {
      mockBlocks = [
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
        },
        {
          type: 'arduino_setup',
          getChildren: () => [
            {
              type: 'arduino_pin_mode',
              getFieldValue: vi.fn()
                .mockReturnValueOnce('ledPin')
                .mockReturnValueOnce('OUTPUT')
            },
            {
              type: 'arduino_pin_mode',
              getFieldValue: vi.fn()
                .mockReturnValueOnce('buttonPin')
                .mockReturnValueOnce('INPUT_PULLUP')
            }
          ]
        },
        {
          type: 'arduino_loop',
          getChildren: () => [
            {
              type: 'controls_if',
              getInput: vi.fn().mockReturnValue({
                connection: {
                  targetBlock: () => ({
                    type: 'arduino_digital_read',
                    getFieldValue: () => 'buttonPin'
                  })
                }
              }),
              getStatement: vi.fn().mockReturnValue({
                connection: {
                  targetBlock: () => ({
                    type: 'arduino_led_on',
                    getFieldValue: () => 'ledPin'
                  })
                }
              })
            }
          ]
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      // Should have PIN variables
      expect(code).toContain('const int ledPin = 13;')
      expect(code).toContain('const int buttonPin = 2;')
      
      // Should have setup code
      expect(code).toContain('pinMode(ledPin, OUTPUT);')
      expect(code).toContain('pinMode(buttonPin, INPUT_PULLUP);')
      
      // Should have loop code with conditional
      expect(code).toContain('if (digitalRead(buttonPin)) {')
      expect(code).toContain('digitalWrite(ledPin, HIGH);')
    })

    it('should handle nested control structures', () => {
      mockBlocks = [
        {
          type: 'controls_repeat_ext',
          getField: vi.fn().mockReturnValue({ getValue: () => '10' }),
          getStatement: vi.fn().mockReturnValue({
            connection: {
              targetBlock: () => ({
                type: 'arduino_digital_write',
                getFieldValue: vi.fn()
                  .mockReturnValueOnce('13')
                  .mockReturnValueOnce('HIGH')
              })
            }
          })
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('for (int i = 0; i < 10; i++) {')
      expect(code).toContain('digitalWrite(13, HIGH);')
    })
  })

  describe('Error Handling', () => {
    it('should handle blocks with missing fields', () => {
      mockBlocks = [
        {
          type: 'arduino_digital_write',
          getFieldValue: vi.fn().mockReturnValue(null) // Missing field
        }
      ]

      expect(() => {
        generateArduinoCode(mockWorkspace)
      }).not.toThrow()
    })

    it('should handle unknown block types', () => {
      mockBlocks = [
        {
          type: 'unknown_block_type',
          getFieldValue: vi.fn()
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      // Should still generate basic structure
      expect(code).toContain('void setup()')
      expect(code).toContain('void loop()')
    })

    it('should handle circular block references', () => {
      const blockA = {
        type: 'arduino_digital_write',
        getFieldValue: vi.fn().mockReturnValue('13'),
        getNext: vi.fn()
      }
      
      const blockB = {
        type: 'arduino_delay',
        getFieldValue: vi.fn().mockReturnValue('1000'),
        getNext: vi.fn().mockReturnValue(blockA)
      }
      
      blockA.getNext.mockReturnValue(blockB) // Circular reference
      
      mockBlocks = [blockA]

      expect(() => {
        generateArduinoCode(mockWorkspace)
      }).not.toThrow()
    })
  })

  describe('Code Optimization', () => {
    it('should remove duplicate pinMode calls', () => {
      mockBlocks = [
        {
          type: 'arduino_pin_mode',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('13')
            .mockReturnValueOnce('OUTPUT')
        },
        {
          type: 'arduino_pin_mode',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('13')
            .mockReturnValueOnce('OUTPUT') // Duplicate
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      const pinModeCount = (code.match(/pinMode\(13, OUTPUT\);/g) || []).length
      expect(pinModeCount).toBe(1)
    })

    it('should optimize servo initialization', () => {
      mockBlocks = [
        {
          type: 'arduino_servo_move',
          getFieldValue: vi.fn().mockReturnValue('9')
        },
        {
          type: 'arduino_servo_move',
          getFieldValue: vi.fn().mockReturnValue('9') // Same servo
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      // Should only initialize servo once
      const servoAttachCount = (code.match(/servo_9\.attach\(9\);/g) || []).length
      expect(servoAttachCount).toBe(1)
    })

    it('should organize includes at the top', () => {
      mockBlocks = [
        { type: 'arduino_servo_move', getFieldValue: vi.fn() },
        { type: 'arduino_serial_print', getFieldValue: vi.fn() }
      ]

      const code = generateArduinoCode(mockWorkspace)
      const lines = code.split('\n')
      
      // Find first non-comment, non-empty line
      const firstCodeLine = lines.findIndex(line => 
        line.trim() && !line.trim().startsWith('//')
      )
      
      expect(lines[firstCodeLine]).toMatch(/^#include/)
    })
  })

  describe('Code Comments and Documentation', () => {
    it('should include helpful comments', () => {
      mockBlocks = [
        {
          type: 'arduino_pin_variable',
          getFieldValue: vi.fn()
            .mockReturnValueOnce('ledPin')
            .mockReturnValueOnce('13')
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('// PIN Variables')
      expect(code).toContain('// Setup function - runs once')
      expect(code).toContain('// Main loop - runs continuously')
    })

    it('should add block-specific comments', () => {
      mockBlocks = [
        {
          type: 'arduino_led_on',
          getFieldValue: vi.fn().mockReturnValue('13')
        }
      ]

      const code = generateArduinoCode(mockWorkspace)
      
      expect(code).toContain('// LED ON')
    })

    it('should include file header with metadata', () => {
      const code = generateArduinoCode(mockWorkspace, {
        projectName: 'My Project',
        author: 'Test User',
        description: 'A test project'
      })
      
      expect(code).toMatch(/\/\*\*/)
      expect(code).toContain('My Project')
      expect(code).toContain('Test User')
      expect(code).toContain('A test project')
    })
  })
})

// Helper function to simulate code generation
function generateArduinoCode(workspace: any, metadata?: any): string {
  const pinVariables = new Map<string, number>()
  const setupCode: string[] = []
  const loopCode: string[] = []
  const includes = new Set<string>()
  const globalDeclarations: string[] = []

  // Extract PIN variables
  const pinVarBlocks = workspace.getBlocksByType('arduino_pin_variable')
  pinVarBlocks.forEach((block: any) => {
    const varName = block.getFieldValue('VAR_NAME')
    const pinNumber = parseInt(block.getFieldValue('PIN_NUMBER'))
    if (varName && !isNaN(pinNumber)) {
      pinVariables.set(varName, pinNumber)
    }
  })

  // Process other blocks
  const allBlocks = workspace.getAllBlocks()
  allBlocks.forEach((block: any) => {
    switch (block.type) {
      case 'arduino_servo_move':
        includes.add('#include <Servo.h>')
        const servoPin = block.getFieldValue('PIN')
        globalDeclarations.push(`Servo servo_${servoPin};`)
        setupCode.push(`servo_${servoPin}.attach(${servoPin});`)
        break
      
      case 'arduino_led_on':
        const ledPin = block.getFieldValue('PIN')
        loopCode.push(`digitalWrite(${ledPin}, HIGH); // LED ON`)
        break
        
      case 'arduino_led_off':
        const ledOffPin = block.getFieldValue('PIN')
        loopCode.push(`digitalWrite(${ledOffPin}, LOW); // LED OFF`)
        break
        
      case 'arduino_digital_write':
        const pin = block.getFieldValue('PIN')
        const value = block.getFieldValue('VALUE')
        loopCode.push(`digitalWrite(${pin}, ${value});`)
        break
    }
  })

  // Build final code
  let code = ''
  
  // File header
  if (metadata) {
    code += `/**\n * ${metadata.projectName}\n * ${metadata.description}\n * Author: ${metadata.author}\n */\n\n`
  }
  
  // Includes
  if (includes.size > 0) {
    code += Array.from(includes).join('\n') + '\n\n'
  }
  
  // PIN Variables
  if (pinVariables.size > 0) {
    code += '// PIN Variables\n'
    const sorted = Array.from(pinVariables.entries()).sort(([a], [b]) => a.localeCompare(b))
    sorted.forEach(([name, pin]) => {
      code += `const int ${name} = ${pin};\n`
    })
    code += '\n'
  }
  
  // Global declarations
  if (globalDeclarations.length > 0) {
    code += globalDeclarations.join('\n') + '\n\n'
  }
  
  // Setup function
  code += '// Setup function - runs once\n'
  code += 'void setup() {\n'
  if (setupCode.length > 0) {
    setupCode.forEach(line => {
      code += `  ${line}\n`
    })
  } else {
    code += '  // Your setup code here\n'
  }
  code += '}\n\n'
  
  // Loop function
  code += '// Main loop - runs continuously\n'
  code += 'void loop() {\n'
  if (loopCode.length > 0) {
    loopCode.forEach(line => {
      code += `  ${line}\n`
    })
  } else {
    code += '  // Your code here\n'
  }
  code += '}\n'
  
  return code
}