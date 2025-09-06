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
  }

  /**
   * Window Resize Handler
   */
  private onWindowResize(): void {
    // Blockly will automatically adjust via its own event listener
  }

  /**
   * Keyboard Shortcuts Handler
   */
  private handleKeyboardShortcuts(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 'n':
          e.preventDefault()
          this.newProject()
          break
        case 'o':
          e.preventDefault()
          this.openProject()
          break
        case 's':
          e.preventDefault()
          this.saveProject()
          break
        case 'r':
          e.preventDefault()
          this.compileCode()
          break
        case 'u':
          e.preventDefault()
          this.uploadCode()
          break
        case 'z':
          e.preventDefault()
          this.scratchBlocksManager.undo()
          break
        case 'y':
          e.preventDefault()
          this.scratchBlocksManager.redo()
          break
      }
    }
  }

  /**
   * Show generated code
   */
  private showGeneratedCode(code: string): void {
    // Update the code output in the right panel
    const codeOutput = document.getElementById('codeOutput')
    if (codeOutput) {
      codeOutput.textContent = code
    }

    // Switch to code tab
    const codeTab = document.getElementById('codeTab')
    codeTab?.click()

    // Also show in modal window
    const codeWindow = document.getElementById('codeWindow')
    const codeContent = document.getElementById('codeContent')
    if (codeWindow && codeContent) {
      codeContent.textContent = code
      codeWindow.style.display = 'flex'
    }
  }

  /**
   * Refresh serial ports
   */
  private async refreshPorts(): Promise<void> {
    try {
      const portSelect = document.getElementById('portSelect') as HTMLSelectElement
      if (!portSelect) return

      if (window.electronAPI) {
        const ports = await window.electronAPI.serial.listPorts()
        
        // Clear current options except the first one
        portSelect.innerHTML = '<option value="">Auto-detect</option>'
        
        // Add detected ports
        ports.forEach(port => {
          const option = document.createElement('option')
          option.value = port.path
          option.textContent = `${port.path} (${port.manufacturer || 'Unknown'})`
          portSelect.appendChild(option)
        })
        
        this.showNotification(t('success.portsRefreshed'), 'success')
      } else {
        this.showNotification(t('error.webNotSupported'), 'error')
      }
    } catch (error) {
      console.error('Error refreshing ports:', error)
      this.showNotification(t('error.refreshPorts'), 'error')
    }
  }

  /**
   * Copy generated code to clipboard
   */
  private async copyCode(): Promise<void> {
    try {
      const codeOutput = document.getElementById('codeOutput')
      if (!codeOutput) return

      const code = codeOutput.textContent || ''
      
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(code)
        this.showNotification(t('success.codeCopied'), 'success')
      } else {
        // Fallback for older browsers
        const textArea = document.createElement('textarea')
        textArea.value = code
        document.body.appendChild(textArea)
        textArea.select()
        document.execCommand('copy')
        document.body.removeChild(textArea)
        this.showNotification(t('success.codeCopied'), 'success')
      }
    } catch (error) {
      console.error('Error copying code:', error)
      this.showNotification(t('error.copyCode'), 'error')
    }
  }

  /**
   * Export sketch as .ino file
   */
  private exportSketch(): void {
    try {
      const code = this.scratchBlocksManager.generateArduinoCode()
      
      if (window.electronAPI) {
        // Use Electron API for file save dialog
        window.electronAPI.project.exportSketch(code).then((result: any) => {
          if (result.success) {
            this.showNotification(t('success.sketchExported'), 'success')
          } else {
            this.showNotification(t('error.exportSketch'), 'error')
          }
        }).catch((error: Error) => {
          console.error('Export error:', error)
          this.showNotification(t('error.exportSketch'), 'error')
        })
      } else {
        // Web fallback: download file
        const blob = new Blob([code], { type: 'text/plain' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'arduino_sketch.ino'
        a.click()
        URL.revokeObjectURL(url)
        this.showNotification(t('success.sketchExported'), 'success')
      }
    } catch (error) {
      console.error('Error exporting sketch:', error)
      this.showNotification(t('error.exportSketch'), 'error')
    }
  }

  /**
   * Checks for unsaved changes
   */
  private hasUnsavedChanges(): boolean {
    // Simple implementation - could be extended
    return this.scratchBlocksManager.getStats().blocks > 2 // Mehr als Setup + Loop
  }

  /**
   * Shows success message
   */
  private showSuccess(message: string): void {
    this.showNotification(message, 'success')
  }

  /**
   * Show error message
   */
  private showError(title: string, message: string): void {
    this.showNotification(`${title}: ${message}`, 'error')
  }

  /**
   * Shows notification
   */
  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    const notification = document.createElement('div')
    notification.className = `notification ${type}`
    notification.textContent = message
    
    document.body.appendChild(notification)
    
    setTimeout(() => {
      notification.remove()
    }, 5000)
  }

  /**
   * Cleanup on exit
   */
  private cleanup(): void {
    try {
      this.scratchBlocksManager.dispose()
      console.log('App cleanup completed')
    } catch (error) {
      console.error('Error during cleanup:', error)
    }
  }
}
