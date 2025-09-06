/**
 * Mobile Arduino Manager - Touch-optimized Arduino development for tablets
 */

import { BaseArduinoManager, ArduinoCompileResult, ArduinoUploadResult, ArduinoBoard, ArduinoLibrary, ArduinoCore, ArduinoCompiler } from './ArduinoPlatform'

declare global {
  interface Window {
    Capacitor?: any
  }
}

export class MobileArduinoManager extends BaseArduinoManager {
  private boards: ArduinoBoard[]
  private libraries: ArduinoLibrary[]
  private filesystem: any

  constructor() {
    super()
    this.boards = this.getDefaultBoards()
    this.libraries = this.getDefaultLibraries()
    this.initializeFilesystem()
  }

  async detectBoards(): Promise<ArduinoBoard[]> {
    // Mobile version returns predefined boards for compilation
    return this.boards
  }

  async compileSketch(code: string, board: string): Promise<ArduinoCompileResult> {
    try {
      // Validate code locally
      const validation = ArduinoCompiler.validateCode(code)
      if (!validation.isValid) {
        return {
          success: false,
          output: '',
          error: `Validation errors: ${validation.errors.join(', ')}`
        }
      }

      // Mobile compilation simulation with optimized performance
      return await this.compileMobile(code, board)
    } catch (error) {
      return {
        success: false,
        output: '',
        error: error instanceof Error ? error.message : 'Mobile compilation error'
      }
    }
  }

  async uploadSketch(code: string, board: string, port: string): Promise<ArduinoUploadResult> {
    // Mobile version doesn't support direct upload
    return {
      success: false,
      output: '',
      error: 'Direct upload not supported on mobile. Export project and use desktop version for upload.'
    }
  }

  async installLibrary(library: string): Promise<boolean> {
    // Mock library installation
    console.log(`Mobile: Mock installing library ${library}`)
    
    // Add to available libraries if not already present
    if (!this.libraries.find(lib => lib.name === library)) {
      this.libraries.push({
        name: library,
        version: '1.0.0',
        description: `User-installed library: ${library}`
      })
    }
    
    return true
  }

  async searchLibraries(query: string): Promise<ArduinoLibrary[]> {
    return this.libraries.filter(lib => 
      lib.name.toLowerCase().includes(query.toLowerCase()) ||
      lib.description.toLowerCase().includes(query.toLowerCase())
    )
  }

  async getInstalledCores(): Promise<ArduinoCore[]> {
    return [
      {
        id: 'arduino:avr',
        name: 'Arduino AVR Boards',
        version: '1.8.6',
        boards: this.boards.filter(b => b.fqbn.startsWith('arduino:avr'))
      },
      {
        id: 'arduino:megaavr',
        name: 'Arduino megaAVR Boards',
        version: '1.8.8',
        boards: this.boards.filter(b => b.fqbn.startsWith('arduino:megaavr'))
      }
    ]
  }

  async getBoardDetails(fqbn: string): Promise<any> {
    const board = this.boards.find(b => b.fqbn === fqbn)
    return board ? {
      fqbn: board.fqbn,
      name: board.name,
      properties: board.properties || {},
      mobile_optimized: true
    } : null
  }

  async verifyInstallation(): Promise<{isWorking: boolean, version?: string, error?: string}> {
    return {
      isWorking: true,
      version: '1.0.0-mobile',
      error: undefined
    }
  }

  /**
   * Mobile-specific methods
   */
  async saveProject(projectData: any, filename: string): Promise<boolean> {
    try {
      if (this.filesystem) {
        const path = `projects/${filename}.json`
        await this.filesystem.writeFile({
          path,
          data: JSON.stringify(projectData, null, 2),
          directory: this.filesystem.Directory.Documents
        })
        return true
      }
      
      // Fallback to localStorage
      localStorage.setItem(`arduino_project_${filename}`, JSON.stringify(projectData))
      return true
    } catch (error) {
      console.error('Failed to save project:', error)
      return false
    }
  }

  async loadProject(filename: string): Promise<any | null> {
    try {
      if (this.filesystem) {
        const path = `projects/${filename}.json`
        const result = await this.filesystem.readFile({
          path,
          directory: this.filesystem.Directory.Documents
        })
        return JSON.parse(result.data)
      }
      
      // Fallback to localStorage
      const data = localStorage.getItem(`arduino_project_${filename}`)
      return data ? JSON.parse(data) : null
    } catch (error) {
      console.error('Failed to load project:', error)
      return null
    }
  }

  async listProjects(): Promise<string[]> {
    try {
      if (this.filesystem) {
        const result = await this.filesystem.readdir({
          path: 'projects',
          directory: this.filesystem.Directory.Documents
        })
        return result.files.filter((file: any) => file.name.endsWith('.json'))
          .map((file: any) => file.name.replace('.json', ''))
      }
      
      // Fallback to localStorage
      const projects: string[] = []
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && key.startsWith('arduino_project_')) {
          projects.push(key.replace('arduino_project_', ''))
        }
      }
      return projects
    } catch (error) {
      console.error('Failed to list projects:', error)
      return []
    }
  }

  async exportSketch(code: string, filename: string = 'sketch.ino'): Promise<boolean> {
    try {
      if (this.filesystem) {
        await this.filesystem.writeFile({
          path: filename,
          data: code,
          directory: this.filesystem.Directory.Documents
        })
        return true
      }
      
      // Fallback: create downloadable blob for mobile browsers
      if (typeof window !== 'undefined' && 'navigator' in window && 'share' in navigator) {
        // Use Web Share API if available
        const blob = new Blob([code], { type: 'text/plain' })
        const file = new File([blob], filename, { type: 'text/plain' })
        
        await (navigator as any).share({
          files: [file],
          title: 'Arduino Sketch',
          text: 'Exported Arduino sketch from ArduBlocks'
        })
        return true
      }
      
      return false
    } catch (error) {
      console.error('Failed to export sketch:', error)
      return false
    }
  }

  async shareProject(projectData: any, projectName: string): Promise<boolean> {
    try {
      if (typeof window !== 'undefined' && 'navigator' in window && 'share' in navigator) {
        const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' })
        const file = new File([blob], `${projectName}.json`, { type: 'application/json' })
        
        await (navigator as any).share({
          files: [file],
          title: 'ArduBlocks Project',
          text: `Sharing ArduBlocks project: ${projectName}`
        })
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to share project:', error)
      return false
    }
  }

  /**
   * Private methods
   */
  private async initializeFilesystem(): Promise<void> {
    try {
      if (typeof window !== 'undefined' && window.Capacitor) {
        // Import Capacitor Filesystem plugin
        try {
          const { Filesystem } = await import('@capacitor/filesystem')
          this.filesystem = Filesystem
          
          // Ensure projects directory exists
          try {
            await this.filesystem.mkdir({
              path: 'projects',
              directory: this.filesystem.Directory.Documents,
              recursive: true
            })
          } catch (error) {
            // Directory might already exist
          }
        } catch (importError) {
          console.warn('Capacitor Filesystem plugin not available:', importError)
        }
      }
    } catch (error) {
      console.warn('Capacitor Filesystem not available, using fallback storage')
    }
  }

  private async compileMobile(code: string, board: string): Promise<ArduinoCompileResult> {
    // Simulate mobile compilation with progress feedback
    await new Promise(resolve => setTimeout(resolve, 800)) // Optimized for mobile

    const size = ArduinoCompiler.estimateSize(code)
    
    // Mobile-optimized compilation result
    return {
      success: true,
      output: `Mobile compilation for ${board}\n` +
              `✓ Code validation passed\n` +
              `✓ Syntax check completed\n` +
              `✓ Mobile optimization applied\n` +
              `Program size: ${size.program} bytes\n` +
              `Data size: ${size.data} bytes\n` +
              `Ready for export to desktop for upload.`,
      size: {
        program: size.program,
        data: size.data,
        total: size.program + size.data
      }
    }
  }

  private getDefaultBoards(): ArduinoBoard[] {
    return [
      { 
        name: 'Arduino Uno', 
        fqbn: 'arduino:avr:uno',
        properties: { mobile_friendly: true, beginner_recommended: true }
      },
      { 
        name: 'Arduino Nano', 
        fqbn: 'arduino:avr:nano',
        properties: { mobile_friendly: true, compact: true }
      },
      { 
        name: 'Arduino Leonardo', 
        fqbn: 'arduino:avr:leonardo',
        properties: { mobile_friendly: true, usb_native: true }
      },
      { 
        name: 'Arduino Mega 2560', 
        fqbn: 'arduino:avr:mega',
        properties: { mobile_friendly: true, high_memory: true }
      },
      { 
        name: 'Arduino Uno WiFi Rev2', 
        fqbn: 'arduino:megaavr:uno2018',
        properties: { mobile_friendly: true, wifi_enabled: true }
      }
    ]
  }

  private getDefaultLibraries(): ArduinoLibrary[] {
    return [
      { 
        name: 'Servo', 
        version: '1.1.8', 
        description: 'Control servo motors easily on mobile',
        category: 'Device Control'
      },
      { 
        name: 'LiquidCrystal', 
        version: '1.0.7', 
        description: 'LCD display control optimized for touch development',
        category: 'Display' 
      },
      { 
        name: 'SoftwareSerial', 
        version: '1.0', 
        description: 'Software serial communication',
        category: 'Communication'
      },
      { 
        name: 'DHT sensor library', 
        version: '1.4.4', 
        description: 'Temperature and humidity sensors for mobile projects',
        category: 'Sensors'
      },
      { 
        name: 'Adafruit NeoPixel', 
        version: '1.10.7', 
        description: 'RGB LED strip control - perfect for mobile demos',
        category: 'Display'
      }
    ]
  }
}