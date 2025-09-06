/**
 * Web Arduino Manager - Browser-based Arduino compilation and project management
 */

import { BaseArduinoManager, ArduinoCompileResult, ArduinoUploadResult, ArduinoBoard, ArduinoLibrary, ArduinoCore, ArduinoCompiler } from './ArduinoPlatform'

export class WebArduinoManager extends BaseArduinoManager {
  private compilationEndpoint: string
  private boards: ArduinoBoard[]
  private libraries: ArduinoLibrary[]

  constructor(compilationEndpoint?: string) {
    super()
    // Use standalone server endpoint if available, fallback to local compilation
    this.compilationEndpoint = compilationEndpoint || '/api/arduino/compile'
    this.boards = this.getDefaultBoards()
    this.libraries = this.getDefaultLibraries()
  }

  async detectBoards(): Promise<ArduinoBoard[]> {
    // In web environment, return predefined boards
    return this.boards
  }

  async compileSketch(code: string, board: string): Promise<ArduinoCompileResult> {
    try {
      // First validate code locally
      const validation = ArduinoCompiler.validateCode(code)
      if (!validation.isValid) {
        return {
          success: false,
          output: '',
          error: `Validation errors: ${validation.errors.join(', ')}`
        }
      }

      // Try server-side compilation if endpoint is available
      if (await this.isServerAvailable()) {
        return await this.compileOnServer(code, board)
      }

      // Fallback to client-side validation and mock compilation
      return await this.compileLocally(code, board)
    } catch (error) {
      return {
        success: false,
        output: '',
        error: error instanceof Error ? error.message : 'Unknown compilation error'
      }
    }
  }

  async uploadSketch(code: string, board: string, port: string): Promise<ArduinoUploadResult> {
    // Web version doesn't support direct upload
    return {
      success: false,
      output: '',
      error: 'Direct upload not supported in web version. Use export function instead.'
    }
  }

  async installLibrary(library: string): Promise<boolean> {
    // Mock installation for web version
    console.log(`Mock: Installing library ${library}`)
    return true
  }

  async searchLibraries(query: string): Promise<ArduinoLibrary[]> {
    // Filter built-in libraries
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
      properties: board.properties || {}
    } : null
  }

  async verifyInstallation(): Promise<{isWorking: boolean, version?: string, error?: string}> {
    return {
      isWorking: true,
      version: '1.0.0-web',
      error: undefined
    }
  }

  /**
   * Web-specific methods
   */
  async exportSketch(code: string, filename: string = 'sketch.ino'): Promise<void> {
    const blob = new Blob([code], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  async exportProject(projectData: any, filename: string = 'project.json'): Promise<void> {
    const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  /**
   * Private methods
   */
  private async isServerAvailable(): Promise<boolean> {
    try {
      const response = await fetch('/api/health', { method: 'GET' })
      return response.ok
    } catch {
      return false
    }
  }

  private async compileOnServer(code: string, board: string): Promise<ArduinoCompileResult> {
    const response = await fetch(this.compilationEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ code, board })
    })

    const result = await response.json()
    return result
  }

  private async compileLocally(code: string, board: string): Promise<ArduinoCompileResult> {
    // Simulate compilation delay
    await new Promise(resolve => setTimeout(resolve, 1000))

    const size = ArduinoCompiler.estimateSize(code)
    
    return {
      success: true,
      output: `Compiling sketch...\nUsing board: ${board}\nSketch uses ${size.program} bytes of program storage space.\nGlobal variables use ${size.data} bytes of dynamic memory.\nCompilation successful (web simulation).`,
      size: {
        program: size.program,
        data: size.data,
        total: size.program + size.data
      }
    }
  }

  private getDefaultBoards(): ArduinoBoard[] {
    return [
      { name: 'Arduino Uno', fqbn: 'arduino:avr:uno' },
      { name: 'Arduino Nano', fqbn: 'arduino:avr:nano' },
      { name: 'Arduino Leonardo', fqbn: 'arduino:avr:leonardo' },
      { name: 'Arduino Mega 2560', fqbn: 'arduino:avr:mega' },
      { name: 'Arduino Uno WiFi Rev2', fqbn: 'arduino:megaavr:uno2018' },
      { name: 'Arduino Nano Every', fqbn: 'arduino:megaavr:nona4809' }
    ]
  }

  private getDefaultLibraries(): ArduinoLibrary[] {
    return [
      { name: 'Servo', version: '1.1.8', description: 'Allows Arduino boards to control a variety of servo motors.' },
      { name: 'LiquidCrystal', version: '1.0.7', description: 'Allows communication with alphanumeric liquid crystal displays (LCDs).' },
      { name: 'SoftwareSerial', version: '1.0', description: 'Multi-instance software serial library' },
      { name: 'WiFi', version: '1.2.7', description: 'Enables network connection (local and Internet) using WiFi' },
      { name: 'Stepper', version: '1.1.3', description: 'Allows Arduino boards to control a variety of stepper motors.' },
      { name: 'DHT sensor library', version: '1.4.4', description: 'Arduino library for DHT11, DHT22, etc Temp & Humidity Sensors' }
    ]
  }
}