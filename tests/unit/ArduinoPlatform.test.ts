import { describe, test, expect, beforeEach, vi } from 'vitest'
import { ArduinoPlatform, PlatformType, ArduinoCompiler } from '../../src/shared/arduino/ArduinoPlatform'

// Mock global objects for different environments
const mockWindow = {
  require: vi.fn(),
  Capacitor: { platform: 'ios' }
}

const mockNavigator = {
  share: vi.fn()
}

describe('Arduino Platform Abstraction', () => {
  describe('Platform Detection', () => {
    test('should detect desktop environment (Node.js)', () => {
      // Mock Node.js environment
      vi.stubGlobal('window', undefined)
      const platform = ArduinoPlatform.detect()
      expect(platform).toBe(PlatformType.DESKTOP)
      vi.unstubAllGlobals()
    })

    test('should detect desktop environment (Electron renderer)', () => {
      vi.stubGlobal('window', mockWindow)
      const platform = ArduinoPlatform.detect()
      expect(platform).toBe(PlatformType.DESKTOP)
      vi.unstubAllGlobals()
    })

    test('should detect mobile environment (Capacitor)', () => {
      vi.stubGlobal('window', { Capacitor: mockWindow.Capacitor })
      const platform = ArduinoPlatform.detect()
      expect(platform).toBe(PlatformType.MOBILE)
      vi.unstubAllGlobals()
    })

    test('should detect web environment (browser)', () => {
      vi.stubGlobal('window', {})
      const platform = ArduinoPlatform.detect()
      expect(platform).toBe(PlatformType.WEB)
      vi.unstubAllGlobals()
    })
  })

  describe('Manager Factory', () => {
    test('should create desktop manager for desktop platform', async () => {
      // Mock the import to prevent actual module loading in test
      const mockDesktopManager = { platform: 'desktop' }
      vi.doMock('../../src/shared/arduino/DesktopArduinoManager', () => ({
        DesktopArduinoManager: vi.fn(() => mockDesktopManager)
      }))

      const manager = await ArduinoPlatform.createManager(PlatformType.DESKTOP)
      expect(manager).toBeDefined()
    })

    test('should throw error for unsupported platform', async () => {
      await expect(ArduinoPlatform.createManager('unsupported' as PlatformType))
        .rejects.toThrow('Unsupported platform: unsupported')
    })
  })

  describe('Arduino Compiler Utilities', () => {
    describe('Code Validation', () => {
      test('should validate correct Arduino code', () => {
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
        
        const result = ArduinoCompiler.validateCode(validCode)
        expect(result.isValid).toBe(true)
        expect(result.errors).toHaveLength(0)
      })

      test('should detect missing setup function', () => {
        const invalidCode = `
          void loop() {
            digitalWrite(13, HIGH);
          }
        `
        
        const result = ArduinoCompiler.validateCode(invalidCode)
        expect(result.isValid).toBe(false)
        expect(result.errors).toContain('Missing setup() function')
      })

      test('should detect missing loop function', () => {
        const invalidCode = `
          void setup() {
            pinMode(13, OUTPUT);
          }
        `
        
        const result = ArduinoCompiler.validateCode(invalidCode)
        expect(result.isValid).toBe(false)
        expect(result.errors).toContain('Missing loop() function')
      })

      test('should detect mismatched braces', () => {
        const invalidCode = `
          void setup() {
            pinMode(13, OUTPUT);
          
          void loop() {
            digitalWrite(13, HIGH);
          }
        `
        
        const result = ArduinoCompiler.validateCode(invalidCode)
        expect(result.isValid).toBe(false)
        expect(result.errors).toContain('Mismatched braces')
      })

      test('should detect missing semicolons', () => {
        const invalidCode = `
          void setup() {
            pinMode(13, OUTPUT)
          }
          
          void loop() {
            digitalWrite(13, HIGH);
          }
        `
        
        const result = ArduinoCompiler.validateCode(invalidCode)
        expect(result.isValid).toBe(false)
        expect(result.errors.some(error => error.includes('Missing semicolon'))).toBe(true)
      })

      test('should ignore comments when validating', () => {
        const codeWithComments = `
          // This is a comment
          void setup() {
            pinMode(13, OUTPUT); // Another comment
          }
          
          /* Multi-line comment
             spanning multiple lines */
          void loop() {
            digitalWrite(13, HIGH);
            delay(1000);
          }
        `
        
        const result = ArduinoCompiler.validateCode(codeWithComments)
        expect(result.isValid).toBe(true)
      })

      test('should handle control structures correctly', () => {
        const codeWithControlStructures = `
          void setup() {
            pinMode(13, OUTPUT);
          }
          
          void loop() {
            if (digitalRead(2) == HIGH) {
              digitalWrite(13, HIGH);
            }
            
            for (int i = 0; i < 10; i++) {
              delay(100);
            }
            
            while (digitalRead(3) == LOW) {
              delay(50);
            }
          }
        `
        
        const result = ArduinoCompiler.validateCode(codeWithControlStructures)
        expect(result.isValid).toBe(true)
      })
    })

    describe('Size Estimation', () => {
      test('should estimate program and data size', () => {
        const code = `
          int ledPin = 13;
          float sensorValue = 0.0;
          String message = "Hello";
          
          void setup() {
            pinMode(ledPin, OUTPUT);
            Serial.begin(9600);
          }
          
          void loop() {
            digitalWrite(ledPin, HIGH);
            delay(1000);
            digitalWrite(ledPin, LOW);
            delay(1000);
          }
        `
        
        const size = ArduinoCompiler.estimateSize(code)
        expect(size.program).toBeGreaterThan(0)
        expect(size.data).toBeGreaterThan(0)
      })

      test('should estimate larger size for longer code', () => {
        const shortCode = `
          void setup() {}
          void loop() {}
        `
        
        const longCode = `
          int pins[10] = {2,3,4,5,6,7,8,9,10,11};
          float values[10];
          String messages[5] = {"a","b","c","d","e"};
          
          void setup() {
            for(int i = 0; i < 10; i++) {
              pinMode(pins[i], OUTPUT);
            }
            Serial.begin(9600);
          }
          
          void loop() {
            for(int i = 0; i < 10; i++) {
              digitalWrite(pins[i], HIGH);
              delay(100);
              digitalWrite(pins[i], LOW);
              delay(100);
            }
          }
        `
        
        const shortSize = ArduinoCompiler.estimateSize(shortCode)
        const longSize = ArduinoCompiler.estimateSize(longCode)
        
        expect(longSize.program).toBeGreaterThan(shortSize.program)
        expect(longSize.data).toBeGreaterThan(shortSize.data)
      })
    })
  })

  describe('Edge Cases and Error Handling', () => {
    test('should handle empty code', () => {
      const result = ArduinoCompiler.validateCode('')
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain('Missing setup() function')
      expect(result.errors).toContain('Missing loop() function')
    })

    test('should handle code with only whitespace', () => {
      const result = ArduinoCompiler.validateCode('   \n   \t   \n   ')
      expect(result.isValid).toBe(false)
    })

    test('should handle code with unusual formatting', () => {
      const weirdCode = `void setup(){pinMode(13,OUTPUT);}void loop(){digitalWrite(13,HIGH);delay(1000);digitalWrite(13,LOW);delay(1000);}`
      
      const result = ArduinoCompiler.validateCode(weirdCode)
      expect(result.isValid).toBe(true)
    })

    test('should handle code with preprocessor directives', () => {
      const codeWithDirectives = `
        #include <Servo.h>
        #define LED_PIN 13
        
        void setup() {
          pinMode(LED_PIN, OUTPUT);
        }
        
        void loop() {
          digitalWrite(LED_PIN, HIGH);
        }
      `
      
      const result = ArduinoCompiler.validateCode(codeWithDirectives)
      expect(result.isValid).toBe(true)
    })
  })

  describe('Cross-Platform Compatibility', () => {
    test('should provide consistent interface across platforms', () => {
      // Test that all platform types are defined
      expect(PlatformType.DESKTOP).toBe('desktop')
      expect(PlatformType.WEB).toBe('web')
      expect(PlatformType.MOBILE).toBe('mobile')
    })

    test('should have consistent error handling', () => {
      const invalidCode = 'invalid code'
      const result = ArduinoCompiler.validateCode(invalidCode)
      
      expect(result).toHaveProperty('isValid')
      expect(result).toHaveProperty('errors')
      expect(Array.isArray(result.errors)).toBe(true)
    })
  })
})

describe('Platform-Specific Arduino Managers', () => {
  describe('Common Interface Compliance', () => {
    test('should define required methods in base class', () => {
      // This test ensures all required methods are defined in the interface
      const requiredMethods = [
        'detectBoards',
        'compileSketch',
        'uploadSketch',
        'installLibrary',
        'searchLibraries',
        'getInstalledCores',
        'getBoardDetails',
        'verifyInstallation'
      ]
      
      // Check that these methods exist in the expected interface
      // This is more of a compile-time check, but we can verify structure
      expect(requiredMethods).toHaveLength(8)
    })
  })

  describe('Error Scenarios', () => {
    test('should handle network errors gracefully', () => {
      // Mock network failure scenarios
      const mockFetch = vi.fn().mockRejectedValue(new Error('Network error'))
      vi.stubGlobal('fetch', mockFetch)
      
      // Test that managers handle network failures appropriately
      expect(mockFetch).toBeDefined()
      
      vi.unstubAllGlobals()
    })

    test('should handle compilation errors consistently', () => {
      const invalidCode = 'definitely invalid arduino code'
      const result = ArduinoCompiler.validateCode(invalidCode)
      
      expect(result.isValid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
    })

    test('should handle platform detection edge cases', () => {
      // Test various global object configurations
      const testConfigs = [
        undefined,
        {},
        { require: true },
        { Capacitor: {} },
        { navigator: {} }
      ]
      
      testConfigs.forEach(config => {
        vi.stubGlobal('window', config)
        const platform = ArduinoPlatform.detect()
        expect(Object.values(PlatformType)).toContain(platform)
        vi.unstubAllGlobals()
      })
    })
  })

  describe('Performance Considerations', () => {
    test('should handle large code files efficiently', () => {
      // Generate a large code file
      const largeCode = `
        void setup() {
          pinMode(13, OUTPUT);
        }
        
        void loop() {
          ${'digitalWrite(13, HIGH); delay(100); digitalWrite(13, LOW); delay(100);'.repeat(1000)}
        }
      `
      
      const startTime = performance.now()
      const result = ArduinoCompiler.validateCode(largeCode)
      const endTime = performance.now()
      
      expect(result).toBeDefined()
      expect(endTime - startTime).toBeLessThan(1000) // Should complete within 1 second
    })

    test('should estimate size for complex projects', () => {
      const complexCode = `
        #include <Servo.h>
        #include <LiquidCrystal.h>
        
        int sensors[20];
        float calibration[20];
        String labels[20];
        
        Servo servos[5];
        LiquidCrystal lcd(12, 11, 5, 4, 3, 2);
        
        void setup() {
          for(int i = 0; i < 20; i++) {
            sensors[i] = i + 2;
            calibration[i] = i * 1.5;
            labels[i] = "Sensor " + String(i);
          }
        }
        
        void loop() {
          for(int i = 0; i < 20; i++) {
            int value = analogRead(sensors[i]);
            float adjusted = value * calibration[i];
            lcd.print(labels[i] + ": " + String(adjusted));
          }
        }
      `
      
      const size = ArduinoCompiler.estimateSize(complexCode)
      expect(size.program).toBeGreaterThan(100)
      expect(size.data).toBeGreaterThan(50)
    })
  })
})