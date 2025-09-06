/**
 * Cross-platform Arduino integration abstraction
 * Provides unified interface for Arduino operations across desktop, web, and mobile platforms
 */

export enum PlatformType {
  DESKTOP = 'desktop',
  WEB = 'web',
  MOBILE = 'mobile'
}

export interface ArduinoCompileResult {
  success: boolean
  output: string
  hexFile?: string
  error?: string
  size?: {
    program: number
    data: number
    total: number
  }
}

export interface ArduinoUploadResult {
  success: boolean
  output: string
  error?: string
}

export interface ArduinoBoard {
  name: string
  fqbn: string
  port?: string
  protocol?: string
  properties?: Record<string, any>
}

export interface ArduinoLibrary {
  name: string
  version: string
  description: string
  author?: string
  category?: string
  architectures?: string[]
}

export interface ArduinoCore {
  id: string
  name: string
  version: string
  boards: ArduinoBoard[]
}

/**
 * Base interface for Arduino operations across all platforms
 */
export abstract class BaseArduinoManager {
  abstract detectBoards(): Promise<ArduinoBoard[]>
  abstract compileSketch(code: string, board: string): Promise<ArduinoCompileResult>
  abstract uploadSketch(code: string, board: string, port: string): Promise<ArduinoUploadResult>
  abstract installLibrary(library: string): Promise<boolean>
  abstract searchLibraries(query: string): Promise<ArduinoLibrary[]>
  abstract getInstalledCores(): Promise<ArduinoCore[]>
  abstract getBoardDetails(fqbn: string): Promise<any>
  abstract verifyInstallation(): Promise<{isWorking: boolean, version?: string, error?: string}>
}

/**
 * Platform detection and manager factory
 */
export class ArduinoPlatform {
  static detect(): PlatformType {
    if (typeof window === 'undefined') {
      // Node.js environment (Electron main process)
      return PlatformType.DESKTOP
    }
    
    if (typeof window !== 'undefined' && (window as any).require) {
      // Electron renderer process
      return PlatformType.DESKTOP
    }
    
    if (typeof window !== 'undefined' && 'Capacitor' in window) {
      // Capacitor mobile app
      return PlatformType.MOBILE
    }
    
    // Browser environment
    return PlatformType.WEB
  }
  
  static async createManager(platform?: PlatformType): Promise<BaseArduinoManager> {
    const targetPlatform = platform || ArduinoPlatform.detect()
    
    switch (targetPlatform) {
      case PlatformType.DESKTOP:
        const { DesktopArduinoManager } = await import('./DesktopArduinoManager')
        return new DesktopArduinoManager()
        
      case PlatformType.WEB:
        const { WebArduinoManager } = await import('./WebArduinoManager')
        return new WebArduinoManager()
        
      case PlatformType.MOBILE:
        const { MobileArduinoManager } = await import('./MobileArduinoManager')
        return new MobileArduinoManager()
        
      default:
        throw new Error(`Unsupported platform: ${targetPlatform}`)
    }
  }
}

/**
 * Cross-platform Arduino compilation utilities
 */
export class ArduinoCompiler {
  /**
   * Validates Arduino code syntax without full compilation
   */
  static validateCode(code: string): {isValid: boolean, errors: string[]} {
    const errors: string[] = []
    
    // Remove comments for analysis
    const codeWithoutComments = code
      .replace(/\/\*[\s\S]*?\*\//g, '') // Remove multi-line comments
      .replace(/\/\/.*$/gm, '') // Remove single-line comments
    
    // Basic syntax validation
    if (!codeWithoutComments.includes('void setup()') && !codeWithoutComments.includes('void setup ()')) {
      errors.push('Missing setup() function')
    }
    
    if (!codeWithoutComments.includes('void loop()') && !codeWithoutComments.includes('void loop ()')) {
      errors.push('Missing loop() function')
    }
    
    // Check for common syntax errors
    const brackets = codeWithoutComments.match(/[{}]/g) || []
    let braceCount = 0
    for (const bracket of brackets) {
      if (bracket === '{') braceCount++
      else braceCount--
    }
    if (braceCount !== 0) {
      errors.push('Mismatched braces')
    }
    
    // Check for semicolons (improved logic)
    const lines = codeWithoutComments.split('\n')
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      if (line && !line.startsWith('#') && !line.endsWith(';') && 
          !line.endsWith('{') && !line.endsWith('}') && line !== '') {
        // Skip function declarations, control structures, and other valid constructs
        if (!line.includes('void ') && !line.includes('if ') && 
            !line.includes('for ') && !line.includes('while ') &&
            !line.includes('else') && !line.includes('switch') &&
            !line.includes('case ') && !line.includes('default:') &&
            !line.includes('break') && !line.includes('continue') &&
            !line.includes('return') && !line.includes('goto') &&
            !line.includes('typedef') && !line.includes('struct') &&
            !line.includes('enum') && !line.includes('class')) {
          // Check if it's a statement that needs semicolon
          if (line.includes('=') || line.includes('(') || 
              line.match(/^\s*(int|float|double|char|bool|String|byte|word|long|short)\s+/) ||
              line.match(/^\s*\w+\s*\(.*\)\s*$/)) {
            errors.push(`Line ${i + 1}: Missing semicolon`)
          }
        }
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }
  
  /**
   * Estimates compiled sketch size
   */
  static estimateSize(code: string): {program: number, data: number} {
    // More sophisticated estimation based on code complexity
    const lines = code.split('\n').filter(line => line.trim() && !line.trim().startsWith('//'))
    
    // Base program size per line
    const programSize = lines.length * 15
    
    // Count data declarations more accurately
    const intMatches = (code.match(/\b(int|byte|char|bool)\s+\w+/g) || []).length * 2
    const floatMatches = (code.match(/\b(float|double)\s+\w+/g) || []).length * 4
    const longMatches = (code.match(/\b(long|word)\s+\w+/g) || []).length * 4
    const stringMatches = (code.match(/\bString\s+\w+/g) || []).length * 8
    const arrayMatches = (code.match(/\w+\s+\w+\[\d+\]/g) || []).length * 10
    
    const dataSize = intMatches + floatMatches + longMatches + stringMatches + arrayMatches
    
    return {
      program: Math.max(programSize, 50), // Minimum program size
      data: Math.max(dataSize, 20) // Minimum data size
    }
  }
}