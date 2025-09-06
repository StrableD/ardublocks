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
      // Update Titel und Labels
      document.title = t('app.title')
      
      // Toolbar
      this.updateToolbar()
      
      // Statusbar
      this.updateStatusbar()
      
      console.log("UI initialized")
      this.updateMenus()

      console.log('UI initialized')
    } catch (error) {
      console.error('Error initializing UI:', error)
    }
  }

  /**
   * Updates the toolbar
   */
  private updateToolbar(): void {
    const toolbar = document.getElementById('toolbar')
    if (!toolbar) return

    toolbar.innerHTML = `
      <div class="toolbar-group">
        <button id="newProject" class="toolbar-btn" title="${t('toolbar.new')}">
          <span class="icon">📄</span>
          ${t('toolbar.new')}
        </button>
        <button id="openProject" class="toolbar-btn" title="${t('toolbar.open')}">
          <span class="icon">📁</span>
          ${t('toolbar.open')}
        </button>
        <button id="saveProject" class="toolbar-btn" title="${t('toolbar.save')}">
          <span class="icon">💾</span>
          ${t('toolbar.save')}
        </button>
      </div>
      
      <div class="toolbar-group">
        <button id="generateCode" class="toolbar-btn" title="${t('toolbar.generate')}">
          <span class="icon">⚡</span>
          ${t('toolbar.generate')}
        </button>
        <button id="compileCode" class="toolbar-btn" title="${t('toolbar.compile')}">
          <span class="icon">🔧</span>
          ${t('toolbar.compile')}
        </button>
        <button id="uploadCode" class="toolbar-btn primary" title="${t('toolbar.upload')}">
          <span class="icon">📤</span>
          ${t('toolbar.upload')}
        </button>
      </div>
      
      <div class="toolbar-group">
        <button id="serialMonitor" class="toolbar-btn" title="${t('toolbar.monitor')}">
          <span class="icon">📺</span>
          ${t('toolbar.monitor')}
        </button>
      </div>
      
      <div class="toolbar-group right">
        <button id="zoomIn" class="toolbar-btn" title="${t('toolbar.zoomIn')}">
          <span class="icon">🔍+</span>
        </button>
        <button id="zoomOut" class="toolbar-btn" title="${t('toolbar.zoomOut')}">
          <span class="icon">🔍-</span>
        </button>
        <button id="zoomReset" class="toolbar-btn" title="${t('toolbar.zoomReset')}">
          <span class="icon">🏠</span>
        </button>
      </div>
      
      <div class="toolbar-group right">
        <select id="languageSelect" class="toolbar-select">
          <option value="de" ${this.currentLanguage === 'de' ? 'selected' : ''}>Deutsch</option>
          <option value="en" ${this.currentLanguage === 'en' ? 'selected' : ''}>English</option>
        </select>
      </div>
    `
  }

  /**
   * Updates the status bar
   */
  private updateStatusbar(): void {
    const statusbar = document.getElementById('statusbar')
    if (!statusbar) return

    statusbar.innerHTML = `
      <div class="status-item">
        <span id="connectionStatus" class="status-indicator ${this.isArduinoConnected ? 'connected' : 'disconnected'}">
          ${this.isArduinoConnected ? '🟢' : '🔴'}
        </span>
        <span id="connectionText">
          ${this.isArduinoConnected ? t('status.connected') : t('status.disconnected')}
        </span>
      </div>
      
      <div class="status-item">
        <span id="projectPath">
          ${this.projectPath || t('status.noProject')}
        </span>
      </div>
      
      <div class="status-item right">
        <span id="blockCount">
          ${t('status.blocks')}: 0
        </span>
      </div>
    `
  }

  /**
   * Updates the menus
   */
  private updateMenus(): void {
    const contextMenu = document.getElementById('contextMenu')
    if (contextMenu) {
      contextMenu.innerHTML = `
        <div class="context-item" data-action="copy">${t('menu.copy')}</div>
        <div class="context-item" data-action="paste">${t('menu.paste')}</div>
        <div class="context-separator"></div>
        <div class="context-item" data-action="duplicate">${t('menu.duplicate')}</div>
        <div class="context-item" data-action="delete">${t('menu.delete')}</div>
        <div class="context-separator"></div>
        <div class="context-item" data-action="help">${t('menu.help')}</div>
      `
    }
  }

  /**
   * Setup Event Listeners
   */
  private setupEventListeners(): void {
    // Toolbar Events
    document.getElementById('newProject')?.addEventListener('click', () => this.newProject())
    document.getElementById('openProject')?.addEventListener('click', () => this.openProject())
    document.getElementById('saveProject')?.addEventListener('click', () => this.saveProject())
    
    document.getElementById('generateCode')?.addEventListener('click', () => this.generateCode())
    document.getElementById('compileCode')?.addEventListener('click', () => this.compileCode())
    document.getElementById('uploadCode')?.addEventListener('click', () => this.uploadCode())
    
    document.getElementById('serialMonitor')?.addEventListener('click', () => this.openSerialMonitor())
    
    // Zoom Events
    document.getElementById('zoomIn')?.addEventListener('click', () => this.scratchBlocksManager.zoom('in'))
    document.getElementById('zoomOut')?.addEventListener('click', () => this.scratchBlocksManager.zoom('out'))
    document.getElementById('zoomReset')?.addEventListener('click', () => this.scratchBlocksManager.zoom('reset'))
    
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
      
      // UI neu initialisieren
      this.initializeUI()
      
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
    // Create code window
    const codeWindow = document.getElementById('codeWindow')
    if (codeWindow) {
      codeWindow.style.display = 'block'
      const codeContent = document.getElementById('codeContent')
      if (codeContent) {
        codeContent.textContent = code
      }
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
