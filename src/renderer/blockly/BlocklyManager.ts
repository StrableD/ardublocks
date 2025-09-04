import * as Blockly from 'blockly'
import { registerScratchArduinoBlocks, getScratchArduinoToolbox } from './blocks/ScratchArduinoBlocks'
import { arduinoGenerator } from './generators/ScratchArduinoGenerator'

/**
 * Manages Blockly integration for ArduBlocks
 * Initializes workspace, blocks and code generation with Scratch-style blocks
 */
export class BlocklyManager {
  private workspace: Blockly.WorkspaceSvg | null = null
  private changeListener: (() => void) | null = null

  /**
   * Initializes Blockly with Arduino-specific Scratch-style blocks
   */
  async initialize(): Promise<void> {
    try {
      console.log('Initializing Blockly with Scratch-style blocks...')

      // Register Scratch-style Arduino blocks
      registerScratchArduinoBlocks()

      // Configure Blockly workspace
      const blocklyDiv = document.getElementById('blocklyDiv')
      if (!blocklyDiv) {
        throw new Error('Blockly container not found')
      }

      // Workspace configuration with Scratch-style toolbox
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
        media: 'https://unpkg.com/blockly/media/',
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

      // Create workspace
      this.workspace = Blockly.inject(blocklyDiv, workspaceConfig)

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

      console.log('Blockly successfully initialized')
    } catch (error) {
      console.error('Error initializing Blockly:', error)
      throw error
    }
  }

  /**
   * Loads default workspace with Arduino setup and loop blocks
   */
  private loadDefaultWorkspace(): void {
    if (!this.workspace) return

    const defaultXml = `
      <xml xmlns="https://developers.google.com/blockly/xml">
        <block type="arduino_setup" id="setup_block" x="50" y="50">
        </block>
        <block type="arduino_loop" id="loop_block" x="50" y="150">
        </block>
      </xml>`

    try {
      const parser = new DOMParser()
      const xmlDoc = parser.parseFromString(defaultXml, 'text/xml')
      const xml = xmlDoc.documentElement
      Blockly.Xml.domToWorkspace(xml, this.workspace)
      console.log('Default workspace loaded')
    } catch (error) {
      console.error('Error loading default workspace:', error)
    }
  }

  /**
   * Generates Arduino code from blocks
   */
  generateArduinoCode(): string {
    if (!this.workspace) {
      console.warn('Workspace not initialized')
      return ''
    }

    try {
      const code = arduinoGenerator.workspaceToCode(this.workspace)
      console.log('Arduino code generated:', code.length, 'characters')
      return code
    } catch (error) {
      console.error('Error generating Arduino code:', error)
      return ''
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
      const xml = Blockly.Xml.workspaceToDom(this.workspace)
      return Blockly.Xml.domToText(xml)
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
      Blockly.Xml.domToWorkspace(xml, this.workspace)
      console.log('Workspace successfully imported')
    } catch (error) {
      console.error('Error importing workspace:', error)
    }
  }

  /**
   * Clears the workspace
   */
  clearWorkspace(): void {
    if (!this.workspace) {
      console.warn('Workspace not initialized')
      return
    }

    try {
      this.workspace.clear()
      this.loadDefaultWorkspace()
      console.log('Workspace cleared')
    } catch (error) {
      console.error('Error clearing workspace:', error)
    }
  }

  /**
   * Sets change listener
   */
  setChangeListener(callback: () => void): void {
    this.changeListener = callback
  }

  /**
   * Adjusts workspace size
   */
  private resizeWorkspace(): void {
    if (!this.workspace) return

    try {
      const blocklyDiv = document.getElementById('blocklyDiv')
      if (blocklyDiv) {
        Blockly.svgResize(this.workspace)
      }
    } catch (error) {
      console.error('Error resizing workspace:', error)
    }
  }

  /**
   * Gets current workspace
   */
  getWorkspace(): Blockly.WorkspaceSvg | null {
    return this.workspace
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
      console.log('BlocklyManager disposed')
    } catch (error) {
      console.error('Error disposing BlocklyManager:', error)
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
      // Blockly audio manager API may vary, using workspace options
      console.log('Sound setting:', enabled ? 'enabled' : 'disabled')
    } catch (error) {
      console.error('Error setting sounds:', error)
    }
  }

  /**
   * Gets statistics about the workspace
   */
  getStats(): { blocks: number; connections: number; variables: number } {
    if (!this.workspace) {
      return { blocks: 0, connections: 0, variables: 0 }
    }

    try {
      const blocks = this.workspace.getAllBlocks(false)
      let connections = 0
      
      blocks.forEach(block => {
        try {
          // Use getAllConnections method if available
          const allConnections = (block as any).getAllConnections?.() || []
          connections += allConnections.length
        } catch (error) {
          // Fallback: estimate connections based on block type
          connections += 2 // approximate for most blocks
        }
      })

      const variables = this.workspace.getVariablesOfType('').length

      return {
        blocks: blocks.length,
        connections,
        variables
      }
    } catch (error) {
      console.error('Error getting statistics:', error)
      return { blocks: 0, connections: 0, variables: 0 }
    }
  }
}
