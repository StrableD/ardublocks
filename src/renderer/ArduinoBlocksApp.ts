import { ScratchBlocksManager } from './blockly/ScratchBlocksManager'
import { t, setLanguage } from '../shared/i18n'
import type { SupportedLanguage } from '../shared/i18n'
import type { ProjectData, ArduinoBoard } from '../shared/types'

/**
 * Main class for the ArduBlocks application
 * Coordinates UI, Scratch Blocks and Arduino integration
 */
export class ArduinoBlocksApp {
  private scratchBlocksManager: ScratchBlocksManager
  private currentLanguage: 'en' | 'de' = 'de'
  private projectPath: string = ''
  private isArduinoConnected: boolean = false
  private pinVariables: Map<string, number> = new Map() // Track PIN variables

  constructor() {
    this.scratchBlocksManager = new ScratchBlocksManager()
    this.initializeApp()
  }

  /**
   * Initializes the application
   */
  private async initializeApp(): Promise<void> {
    try {
      console.log('Initializing ArduBlocks App...')

      // Load language settings
      await this.loadLanguageSettings()

      // Initialize UI
      this.initializeUI()

      // Initialize Scratch Blocks
      await this.scratchBlocksManager.initialize()

      // Setup Event Listeners
      this.setupEventListeners()

      console.log('ArduBlocks App successfully initialized')
      await this.initializeArduino()
    } catch (error) {
      console.error('Error initializing app:', error)
      this.showError('Initialization Error', error instanceof Error ? error.message : 'Unknown error')
    }
  }

  /**
   * Loads language settings
   */
  private async loadLanguageSettings(): Promise<void> {
    try {
      // Load saved language or use system language
      const savedLanguage = localStorage.getItem('ardublocks-language') as 'en' | 'de' | null
      const browserLanguage = navigator.language.startsWith('de') ? 'de' : 'en'
      
      this.currentLanguage = savedLanguage || browserLanguage
      await setLanguage(this.currentLanguage)
      
      console.log('Language set:', this.currentLanguage)
    } catch (error) {
      console.error('Error loading language settings:', error)
      this.currentLanguage = 'de'
      await setLanguage('de')
    }
  }

  /**
   * Initializes the user interface
   */
  private initializeUI(): void {
    try {
      // Update document title
      document.title = t('app.title')
      
      // Initialize panel tabs functionality
      this.initializePanelTabs()
      
      // Initialize code window modal
      this.initializeCodeWindow()
      
      // Update UI text with current language
      this.updateUIText()
      
      console.log('UI initialized')
    } catch (error) {
      console.error('Error initializing UI:', error)
    }
  }

  /**
   * Initialize panel tabs functionality
   */
  private initializePanelTabs(): void {
    const boardTab = document.getElementById('boardTab')
    const codeTab = document.getElementById('codeTab')
    const boardPanel = document.getElementById('boardPanel')
    const codePanel = document.getElementById('codePanel')

    boardTab?.addEventListener('click', () => {
      boardTab.classList.add('active')
      codeTab?.classList.remove('active')
      boardPanel?.style.setProperty('display', 'block')
      codePanel?.style.setProperty('display', 'none')
    })

    codeTab?.addEventListener('click', () => {
      codeTab.classList.add('active')
      boardTab?.classList.remove('active')
      codePanel?.style.setProperty('display', 'block')
      boardPanel?.style.setProperty('display', 'none')
    })
  }

  /**
   * Initialize code window modal
   */
  private initializeCodeWindow(): void {
    const closeBtn = document.getElementById('closeCodeWindow')
    const codeWindow = document.getElementById('codeWindow')

    closeBtn?.addEventListener('click', () => {
      if (codeWindow) {
        codeWindow.style.display = 'none'
      }
    })

    // Close modal when clicking outside
    codeWindow?.addEventListener('click', (e) => {
      if (e.target === codeWindow) {
        codeWindow.style.display = 'none'
      }
    })
  }

  /**
   * Update UI text with current language
   */
  private updateUIText(): void {
    // Update language selector
    const languageSelect = document.getElementById('languageSelect') as HTMLSelectElement
    if (languageSelect) {
      languageSelect.value = this.currentLanguage
    }

    // Update palette header
    const paletteHeader = document.querySelector('.palette-header')
    if (paletteHeader) {
      paletteHeader.textContent = t('palette.title')
    }

    // Update panel tabs
    const boardTab = document.getElementById('boardTab')
    const codeTab = document.getElementById('codeTab')
    if (boardTab) boardTab.textContent = t('panel.board')
    if (codeTab) codeTab.textContent = t('panel.code')

    // Update board selectors
    const boardLabels = document.querySelectorAll('.board-selector label')
    if (boardLabels.length >= 2) {
      boardLabels[0].textContent = t('board.select') + ':'
      boardLabels[1].textContent = t('port.select') + ':'
    }

    // Update buttons
    this.updateButtonText()
  }

  /**
   * Update button text
   */
  private updateButtonText(): void {
    const buttons = {
      'newProject': t('toolbar.new'),
      'openProject': t('toolbar.open'),
      'saveProject': t('toolbar.save'),
      'generateCode': t('toolbar.generate'),
      'compileCode': t('toolbar.compile'),
      'uploadCode': t('toolbar.upload'),
      'serialMonitor': t('toolbar.monitor'),
      'refreshPorts': t('button.refresh'),
      'copyCode': t('button.copy'),
      'exportSketch': t('button.export')
    }

    Object.entries(buttons).forEach(([id, text]) => {
      const button = document.getElementById(id)
      if (button) button.textContent = text
    })
  }



  /**
   * Updates the status bar
   */
  private updateStatusbar(): void {
    const connectionIndicator = document.getElementById('connectionIndicator')
    const connectionStatus = document.getElementById('connectionStatus')
    const projectStatus = document.getElementById('projectStatus')

    if (connectionIndicator && connectionStatus) {
      if (this.isArduinoConnected) {
        connectionIndicator.classList.add('connected')
        connectionStatus.textContent = t('status.connected')
      } else {
        connectionIndicator.classList.remove('connected')
        connectionStatus.textContent = t('status.disconnected')
      }
    }

    if (projectStatus) {
      projectStatus.textContent = this.projectPath || t('status.noProject')
    }
  }



  /**
   * Setup Event Listeners
   */
  private setupEventListeners(): void {
    // Header navigation events
    document.getElementById('newProject')?.addEventListener('click', () => this.newProject())
    document.getElementById('openProject')?.addEventListener('click', () => this.openProject())
    document.getElementById('saveProject')?.addEventListener('click', () => this.saveProject())
    
    document.getElementById('generateCode')?.addEventListener('click', () => this.generateCode())
    document.getElementById('compileCode')?.addEventListener('click', () => this.compileCode())
    document.getElementById('uploadCode')?.addEventListener('click', () => this.uploadCode())
    
    // Right panel events
    document.getElementById('serialMonitor')?.addEventListener('click', () => this.openSerialMonitor())
    document.getElementById('refreshPorts')?.addEventListener('click', () => this.refreshPorts())
    document.getElementById('copyCode')?.addEventListener('click', () => this.copyCode())
    document.getElementById('exportSketch')?.addEventListener('click', () => this.exportSketch())
    
    // Language Change
    document.getElementById('languageSelect')?.addEventListener('change', (e) => {
      const target = e.target as HTMLSelectElement
      this.changeLanguage(target.value)
    })

    // Scratch Blocks Change Listener
    this.scratchBlocksManager.setChangeListener(() => {
      this.onBlocklyChanged()
    })

    // Window Events
    window.addEventListener('beforeunload', () => this.cleanup())
    window.addEventListener('resize', () => this.onWindowResize())

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e))
  }

  /**
   * Initializes Arduino connection
   */
  private async initializeArduino(): Promise<void> {
    try {
      console.log('Initializing Arduino connection...')
      
      // Use Electron API if available
      if (window.electronAPI) {
        const boards = await window.electronAPI.arduino.getAvailableBoards()
        console.log('Available boards:', boards)
        
        if (boards.length > 0) {
          this.isArduinoConnected = true
          this.updateStatusbar()
        }
      }
    } catch (error) {
      console.error('Error during Arduino initialization:', error)
    }
  }

  /**
   * Create new project
   */
  private async newProject(): Promise<void> {
    try {
      if (this.hasUnsavedChanges()) {
        const save = confirm(t('dialog.saveChanges'))
        if (save) {
          await this.saveProject()
        }
      }

      this.scratchBlocksManager.clearWorkspace()
      this.projectPath = ''
      this.updateStatusbar()
      
      console.log('New project created')
    } catch (error) {
      console.error('Error creating new project:', error)
      this.showError(t('error.newProject'), error instanceof Error ? error.message : 'Unknown error')
    }
  }

  /**
   * Opens a project
   */
  private async openProject(): Promise<void> {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.project.openProject()
        if (result.success && result.project) {
          this.scratchBlocksManager.importWorkspace(result.project.blocks)
          this.projectPath = 'opened-project' // You might want to track this differently
          this.updateStatusbar()
          console.log('Project opened:', this.projectPath)
        }
      } else {
        // Web-Fallback: File Input
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = '.abp'
        input.onchange = (e) => {
          const file = (e.target as HTMLInputElement).files?.[0]
          if (file) {
            const reader = new FileReader()
            reader.onload = (e) => {
              try {
                const content = JSON.parse(e.target?.result as string)
                this.scratchBlocksManager.importWorkspace(content.xml)
                this.projectPath = file.name
                this.updateStatusbar()
              } catch (error) {
                this.showError(t('error.openProject'), error instanceof Error ? error.message : "Unknown error")
              }
            }
            reader.readAsText(file)
          }
        }
        input.click()
      }
    } catch (error) {
      console.error("Error opening project:", error instanceof Error ? error.message : "Unknown error")
      this.showError(t('error.openProject'), error instanceof Error ? error.message : "Unknown error")
    }
  }

  /**
        // Web fallback: file input
   */
  private async saveProject(): Promise<void> {
    try {
      const xml = this.scratchBlocksManager.exportWorkspace()
      const code = this.scratchBlocksManager.generateArduinoCode()
      
      const projectData: ProjectData = {
        name: 'Untitled Project',
        version: '1.0.0',
        description: 'Arduino project created with ArduBlocks',
        createdAt: new Date(),
        lastModified: new Date(),
        blocks: xml,
        generatedCode: code,
        boardType: 'arduino:avr:uno',
        metadata: {
          author: 'ArduBlocks User',
          tags: ['arduino', 'visual-programming'],
          difficulty: 'beginner' as const,
          estimatedTime: 30,
          category: 'general',
          thumbnail: ''
        }
      }

      if (window.electronAPI) {
        const result = await window.electronAPI.project.saveProject(projectData)
        if (result.success) {
          this.projectPath = result.filePath || 'unknown-path'
          this.updateStatusbar()
          console.log('Project saved:', this.projectPath)
        }
      } else {
        // Web-Fallback: Download
        const blob = new Blob([JSON.stringify(projectData, null, 2)], { 
          type: 'application/json' 
        })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'arduino-project.abp'
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Error saving project:', error)
      this.showError(t('error.saveProject'), error instanceof Error ? error.message : "Unknown error")
    }
  }

  /**
   * Code generieren
   */
  private generateCode(): void {
    try {
      const code = this.scratchBlocksManager.generateArduinoCode()
      
      // Show code in separate window or panel
      this.showGeneratedCode(code)
      
      console.log('Arduino code generated')
    } catch (error) {
      console.error('Error generating code:', error)
      this.showError(t('error.generateCode'), error instanceof Error ? error.message : "Unknown error")
    }
  }

  /**
   * Compile code
   */
  private async compileCode(): Promise<void> {
    try {
      const code = this.scratchBlocksManager.generateArduinoCode()
      
      if (window.electronAPI) {
        const result = await window.electronAPI.arduino.compileCode(code)
        if (result.success) {
          this.showSuccess(t('success.compile'))
        } else {
          this.showError(t('error.compile'), result.error || 'Unknown compilation error')
        }
      } else {
        this.showError(t('error.compile'), t('error.webNotSupported'))
      }
    } catch (error) {
      console.error('Error compiling:', error)
      this.showError(t('error.compile'), error instanceof Error ? error.message : "Unknown error")
    }
  }

  /**
   * Code auf Arduino hochladen
   */
  private async uploadCode(): Promise<void> {
    try {
      const code = this.scratchBlocksManager.generateArduinoCode()
      
      if (window.electronAPI) {
        const result = await window.electronAPI.arduino.uploadCode(code)
        if (result.success) {
          this.showSuccess(t('success.upload'))
        } else {
          this.showError(t('error.upload'), result.error || 'Unknown upload error')
        }
      } else {
        this.showError(t('error.upload'), t('error.webNotSupported'))
      }
    } catch (error) {
      console.error('Error uploading:', error)
      this.showError(t('error.upload'), error instanceof Error ? error.message : "Unknown error")
    }
  }

  /**
   * Open Serial Monitor
   */
  private async openSerialMonitor(): Promise<void> {
    try {
      if (window.electronAPI) {
        await window.electronAPI.serial.openMonitor()
      } else {
        this.showError(t('error.serialMonitor'), t('error.webNotSupported'))
      }
    } catch (error) {
      console.error('Error opening Serial Monitor:', error)
      this.showError(t('error.serialMonitor'), error instanceof Error ? error.message : "Unknown error")
    }
  }

  /**
   * Change language
   */
  private async changeLanguage(language: string): Promise<void> {
    try {
      const validLanguage = (language === 'de' || language === 'en') ? language : 'en'
      this.currentLanguage = validLanguage
      await setLanguage(validLanguage)
      localStorage.setItem('ardublocks-language', validLanguage)
      
      // Update UI text
      this.updateUIText()
      
      console.log('Language changed to:', language)
    } catch (error) {
      console.error('Error changing language:', error)
    }
  }

  /**
   * Blockly change handler
   */
  private onBlocklyChanged(): void {
    // Update Block Count
    const stats = this.scratchBlocksManager.getStats()
    const blockCountElement = document.getElementById('blockCount')
    if (blockCountElement) {
      blockCountElement.textContent = `${t('status.blocks')}: ${stats.blocks}`
    }

    // Update PIN variables
    this.updatePinVariables()
  }

  /**
   * Updates PIN variables from workspace analysis
   */
  private updatePinVariables(): void {
    try {
      const workspace = this.scratchBlocksManager.getWorkspace()
      if (!workspace) return

      // Clear current pin variables
      this.pinVariables.clear()

      // Find all arduino_pin_variable blocks
      const pinVariableBlocks = workspace.getBlocksByType('arduino_pin_variable')
      
      pinVariableBlocks.forEach((block: any) => {
        const varName = block.getFieldValue('VAR_NAME')
        const pinNumber = parseInt(block.getFieldValue('PIN_NUMBER'))
        
        if (varName && !isNaN(pinNumber)) {
          this.pinVariables.set(varName, pinNumber)
        }
      })

      // Update the board visualization
      this.updateBoardVisualization()
      this.updatePinVariablesList()
    } catch (error) {
      console.error('Error updating PIN variables:', error)
    }
  }

  /**
   * Updates the board visualization to show assigned pins
   */
  private updateBoardVisualization(): void {
    try {
      // Reset all pin sockets
      const pinSockets = document.querySelectorAll('.pin-socket')
      pinSockets.forEach(socket => {
        socket.classList.remove('assigned', 'used')
      })

      // Highlight assigned pins
      this.pinVariables.forEach((pinNumber, varName) => {
        const pinSocket = document.querySelector(`[data-pin="${pinNumber}"]`)
        if (pinSocket) {
          pinSocket.classList.add('assigned')
          pinSocket.setAttribute('title', `${varName} → Pin ${pinNumber}`)
        }
      })

      // Find used pins (pins referenced in other blocks)
      const workspace = this.scratchBlocksManager.getWorkspace()
      if (workspace) {
        const usedPins = this.findUsedPins(workspace)
        usedPins.forEach(pin => {
          const pinSocket = document.querySelector(`[data-pin="${pin}"]`)
          if (pinSocket && !pinSocket.classList.contains('assigned')) {
            pinSocket.classList.add('used')
          }
        })
      }
    } catch (error) {
      console.error('Error updating board visualization:', error)
    }
  }

  /**
   * Finds all pins used in blocks (not variables)
   */
  private findUsedPins(workspace: any): Set<string> {
    const usedPins = new Set<string>()

    try {
      // Get blocks that use pins directly
      const pinBlocks = [
        'arduino_digital_write',
        'arduino_digital_read', 
        'arduino_analog_write',
        'arduino_pin_mode',
        'arduino_led',
        'arduino_servo',
        'arduino_buzzer'
      ]

      pinBlocks.forEach(blockType => {
        const blocks = workspace.getBlocksByType(blockType)
        blocks.forEach((block: any) => {
          const pin = block.getFieldValue('PIN')
          if (pin) {
            usedPins.add(pin.toString())
          }
        })
      })

      // Handle analog pins specially
      const analogBlocks = workspace.getBlocksByType('arduino_analog_read')
      analogBlocks.forEach((block: any) => {
        const pin = block.getFieldValue('PIN')
        if (pin) {
          usedPins.add(pin)
        }
      })
    } catch (error) {
      console.error('Error finding used pins:', error)
    }

    return usedPins
  }

  /**
   * Updates the PIN variables list display
   */
  private updatePinVariablesList(): void {
    try {
      const pinVariablesList = document.getElementById('pinVariablesList')
      if (!pinVariablesList) return

      // Clear current list
      pinVariablesList.innerHTML = ''

      if (this.pinVariables.size === 0) {
        pinVariablesList.innerHTML = '<div class="no-variables">No PIN variables defined yet</div>'
        return
      }

      // Add each PIN variable
      this.pinVariables.forEach((pinNumber, varName) => {
        const item = document.createElement('div')
        item.className = 'pin-variable-item'
        
        item.innerHTML = `
          <span class="pin-variable-name">${varName}</span>
          <span class="pin-variable-pin">Pin ${pinNumber}</span>
        `
        
        // Add click handler to highlight pin on board
        item.addEventListener('click', () => {
          this.highlightPin(pinNumber.toString())
        })
        
        pinVariablesList.appendChild(item)
      })
    } catch (error) {
      console.error('Error updating PIN variables list:', error)
    }
  }

  /**
   * Highlights a specific pin on the board
   */
  private highlightPin(pin: string): void {
    try {
      // Remove previous highlights
      document.querySelectorAll('.pin-socket.highlighted').forEach(socket => {
        socket.classList.remove('highlighted')
      })

      // Highlight selected pin
      const pinSocket = document.querySelector(`[data-pin="${pin}"]`)
      if (pinSocket) {
        pinSocket.classList.add('highlighted')
        
        // Remove highlight after 2 seconds
        setTimeout(() => {
          pinSocket.classList.remove('highlighted')
        }, 2000)
      }
    } catch (error) {
      console.error('Error highlighting pin:', error)
    }
  }
}
