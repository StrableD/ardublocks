import * as ScratchBlocks from 'scratch-blocks/shim/vertical'
import { registerScratchArduinoBlocks, getScratchArduinoToolbox } from './blocks/ScratchArduinoBlocks'
import { arduinoGenerator } from './generators/ScratchArduinoGenerator'

/**
 * Manages Scratch Blocks integration for ArduBlocks
 * Initializes workspace, blocks and code generation with authentic Scratch blocks
 */
export class ScratchBlocksManager {
  private workspace: any = null
  private changeListener: (() => void) | null = null

  /**
   * Initializes Scratch Blocks with Arduino-specific blocks
   */
  async initialize(): Promise<void> {
    try {
      console.log('Initializing Scratch Blocks...')

      // Register Arduino blocks for Scratch Blocks
      registerScratchArduinoBlocks()

      // Configure Scratch Blocks workspace
      const blocklyDiv = document.getElementById('blocklyDiv')
      if (!blocklyDiv) {
        throw new Error('Blockly container not found')
      }

      // Workspace configuration for Scratch Blocks
      const workspaceConfig = {
        toolbox: getScratchArduinoToolbox(),
        collapse: true,
        comments: true,
        disable: true,
        maxBlocks: Infinity,
        trashcan: true,
        horizontalLayout: false,
        toolboxPosition: 'start',
        css: true,
        media: 'node_modules/scratch-blocks/media/',
        rtl: false,
        scrollbars: true,
        sounds: true,
        oneBasedIndex: true,
        grid: {
          spacing: 20,
          length: 3,
          colour: '#ccc',
          snap: true
        },
        zoom: {
          controls: true,
          wheel: true,
          startScale: 1.0,
          maxScale: 3,
          minScale: 0.3,
          scaleSpeed: 1.2
        }
      }

      // Create Scratch Blocks workspace
      this.workspace = ScratchBlocks.inject(blocklyDiv, workspaceConfig)

      // Register change listener
      this.workspace.addChangeListener(() => {
        if (this.changeListener) {
          this.changeListener()
        }
      })

      // Load default blocks
      this.loadDefaultWorkspace()

      // Resize event
      window.addEventListener('resize', () => this.resizeWorkspace())
      this.resizeWorkspace()

      console.log('Scratch Blocks successfully initialized')
    } catch (error) {
      console.error('Error initializing Scratch Blocks:', error)
      throw error
    }
  }

  /**
   * Loads default Arduino blocks into workspace
   */
  private loadDefaultWorkspace(): void {
    if (!this.workspace) return

    const xml = `
      <xml xmlns="https://developers.google.com/blockly/xml">
        <block type="arduino_setup" deletable="false" x="20" y="20">
        </block>
        <block type="arduino_loop" deletable="false" x="20" y="180">
        </block>
      </xml>
    `
    
    const dom = ScratchBlocks.Xml.textToDom(xml)
    ScratchBlocks.Xml.domToWorkspace(dom, this.workspace)
  }

  /**
   * Generates Arduino code from current workspace
   */
  generateArduinoCode(): string {
    if (!this.workspace) {
      return '// No workspace available'
    }

    try {
      return arduinoGenerator.workspaceToCode(this.workspace)
    } catch (error) {
      console.error('Error generating code:', error)
      return '// Error generating code'
    }
  }

  /**
   * Exports workspace as XML
   */
  exportWorkspace(): string {
    if (!this.workspace) {
      console.warn('Workspace not initialized')
      return ''
    }

    try {
      const xml = ScratchBlocks.Xml.workspaceToDom(this.workspace)
      return ScratchBlocks.Xml.domToText(xml)
    } catch (error) {
      console.error('Error exporting workspace:', error)
      return ''
    }
  }

  /**
   * Imports workspace from XML
   */
  importWorkspace(xmlString: string): void {
    if (!this.workspace) {
      console.warn('Workspace not initialized')
      return
    }

    try {
      this.workspace.clear()
      const parser = new DOMParser()
      const xmlDoc = parser.parseFromString(xmlString, 'text/xml')
      const xml = xmlDoc.documentElement
      ScratchBlocks.Xml.domToWorkspace(xml, this.workspace)
      console.log('Workspace successfully imported')
    } catch (error) {
      console.error('Error importing workspace:', error)
    }
  }

  /**
   * Checks if workspace is ready
   */
  isReady(): boolean {
    return this.workspace !== null
  }

  /**
   * Destroys workspace and cleans up
   */
  dispose(): void {
    try {
      if (this.workspace) {
        this.workspace.dispose()
        this.workspace = null
      }
      this.changeListener = null
      window.removeEventListener('resize', () => this.resizeWorkspace())
      console.log('ScratchBlocksManager disposed')
    } catch (error) {
      console.error('Error disposing ScratchBlocksManager:', error)
    }
  }

  /**
   * Undo last step
   */
  undo(): void {
    if (!this.workspace) return

    try {
      this.workspace.undo(false)
    } catch (error) {
      console.error('Error undoing:', error)
    }
  }

  /**
   * Redo last step
   */
  redo(): void {
    if (!this.workspace) return

    try {
      this.workspace.undo(true)
    } catch (error) {
      console.error('Error redoing:', error)
    }
  }

  /**
   * Zooms workspace
   */
  zoom(direction: 'in' | 'out' | 'reset'): void {
    if (!this.workspace) return

    try {
      const metrics = this.workspace.getMetrics()
      if (!metrics) return

      switch (direction) {
        case 'in':
          this.workspace.zoom(metrics.viewWidth / 2, metrics.viewHeight / 2, 1.2)
          break
        case 'out':
          this.workspace.zoom(metrics.viewWidth / 2, metrics.viewHeight / 2, 0.8)
          break
        case 'reset':
          this.workspace.setScale(1.0)
          this.workspace.scrollCenter()
          break
      }
    } catch (error) {
      console.error('Error zooming:', error)
    }
  }

  /**
   * Centers workspace
   */
  centerWorkspace(): void {
    if (!this.workspace) return

    try {
      this.workspace.scrollCenter()
    } catch (error) {
      console.error('Error centering workspace:', error)
    }
  }

  /**
   * Enables/disables sounds
   */
  setSounds(enabled: boolean): void {
    if (!this.workspace) return

    try {
      console.log('Sound setting:', enabled ? 'enabled' : 'disabled')
    } catch (error) {
      console.error('Error setting sounds:', error)
    }
  }

  /**
   * Resizes the workspace to fit container
   */
  resizeWorkspace(): void {
    if (this.workspace) {
      ScratchBlocks.svgResize(this.workspace)
    }
  }

  /**
   * Sets workspace change listener
   */
  setChangeListener(listener: () => void): void {
    this.changeListener = listener
  }

  /**
   * Clears the workspace
   */
  clearWorkspace(): void {
    if (this.workspace) {
      this.workspace.clear()
      this.loadDefaultWorkspace()
    }
  }

  /**
   * Saves workspace to XML
   */
  saveWorkspace(): string {
    if (!this.workspace) return ''
    
    const xml = ScratchBlocks.Xml.workspaceToDom(this.workspace)
    return ScratchBlocks.Xml.domToText(xml)
  }

  /**
   * Loads workspace from XML
   */
  loadWorkspace(xmlText: string): void {
    if (!this.workspace) return

    try {
      this.workspace.clear()
      const xml = ScratchBlocks.Xml.textToDom(xmlText)
      ScratchBlocks.Xml.domToWorkspace(xml, this.workspace)
    } catch (error) {
      console.error('Error loading workspace:', error)
      this.loadDefaultWorkspace()
    }
  }

  /**
   * Gets workspace instance
   */
  getWorkspace(): any {
    return this.workspace
  }

  /**
   * Gets statistics about the workspace
   */
  getStats(): { blocks: number; connections: number; variables: number } {
    if (!this.workspace) {
      return { blocks: 0, connections: 0, variables: 0 }
    }

    try {
      const stats = this.workspace.getMetrics()
      return {
        blocks: this.workspace.getAllBlocks().length,
        connections: stats.contentWidth || 0,
        variables: Object.keys(this.workspace.variableMap_ || {}).length
      }
    } catch (error) {
      console.error('Error getting statistics:', error)
      return { blocks: 0, connections: 0, variables: 0 }
    }
  }
}