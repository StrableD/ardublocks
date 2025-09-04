import { readFileSync, writeFileSync } from 'fs'
import { join, basename, extname } from 'path'
import { ProjectData } from '../../shared/types'

export interface SaveResult {
  success: boolean
  filePath?: string
  error?: string
}

export interface LoadResult {
  success: boolean
  project?: ProjectData
  error?: string
}

/**
 * Manages saving and loading of ArduBlocks projects
 * Uses a JSON-based format with .abp extension
 */
export class ProjectManager {
  private currentProject: ProjectData | null = null
  private currentFilePath: string | null = null

  /**
   * Creates a new empty project
   */
  createNewProject(name: string = 'Unbenannt'): ProjectData {
    const now = new Date()
    
    this.currentProject = {
      name,
      version: '1.0.0',
      createdAt: now,
      lastModified: now,
      blocks: null,
      generatedCode: '',
      boardType: 'arduino:avr:uno',
      metadata: {
        difficulty: 'beginner'
      }
    }

    this.currentFilePath = null
    return this.currentProject
  }

  /**
   * Saves a project to a file
   */
  async saveProject(filePath: string, projectData: ProjectData): Promise<SaveResult> {
    try {
      // Aktualisiere Metadaten
      projectData.lastModified = new Date()
      
      // Extract project name from filename if not set
      if (!projectData.name || projectData.name === 'Unbenannt') {
        const fileName = basename(filePath, extname(filePath))
        projectData.name = fileName
      }

      // Convert to JSON with formatting
      const jsonData = JSON.stringify(projectData, null, 2)

      // Write file
      writeFileSync(filePath, jsonData, 'utf8')

      // Update current project
      this.currentProject = projectData
      this.currentFilePath = filePath

      console.log(`Project successfully saved: ${filePath}`)

      return {
        success: true,
        filePath
      }
    } catch (error) {
      console.error('Error saving project:', error)
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Loads a project from a file
   */
  async loadProject(filePath: string): Promise<LoadResult> {
    try {
      // Read file
      const fileContent = readFileSync(filePath, 'utf8')
      
      // Parse JSON
      const projectData: ProjectData = JSON.parse(fileContent)

      // Validate project data
      const validationResult = this.validateProjectData(projectData)
      if (!validationResult.valid) {
        throw new Error(`Invalid project file: ${validationResult.error}`)
      }

      // Convert date strings back to Date objects
      projectData.createdAt = new Date(projectData.createdAt)
      projectData.lastModified = new Date(projectData.lastModified)

      // Update current project
      this.currentProject = projectData
      this.currentFilePath = filePath

      console.log(`Project successfully loaded: ${filePath}`)

      return {
        success: true,
        project: projectData
      }
    } catch (error) {
      console.error('Error loading project:', error)
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Validates project data
   */
  private validateProjectData(data: any): { valid: boolean; error?: string } {
    if (!data || typeof data !== 'object') {
      return { valid: false, error: 'No valid project data' }
    }

    const requiredFields = ['name', 'version', 'createdAt', 'lastModified', 'boardType']
    
    for (const field of requiredFields) {
      if (!(field in data)) {
        return { valid: false, error: `Fehlendes Feld: ${field}` }
      }
    }

    // Validiere Board-Type
    if (typeof data.boardType !== 'string' || !data.boardType.includes(':')) {
      return { valid: false, error: 'Invalid board type' }
    }

    return { valid: true }
  }

  /**
   * Exports a project as Arduino sketch
   */
  async exportAsArduinoSketch(projectData: ProjectData, outputPath: string): Promise<SaveResult> {
    try {
      // Erstelle Arduino-Sketch Inhalt
      const sketchContent = this.generateArduinoSketch(projectData)
      
      // Write .ino file
      const sketchName = basename(outputPath, '.ino')
      const inoFilePath = join(outputPath, `${sketchName}.ino`)
      
      writeFileSync(inoFilePath, sketchContent, 'utf8')

      // Create README with project information
      const readmeContent = this.generateReadme(projectData)
      const readmePath = join(outputPath, 'README.md')
      writeFileSync(readmePath, readmeContent, 'utf8')

      return {
        success: true,
        filePath: inoFilePath
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Generates Arduino sketch code
   */
  private generateArduinoSketch(projectData: ProjectData): string {
    const header = `/*
 * ${projectData.name}
 * 
 * Generated by ArduBlocks
 * Created: ${projectData.createdAt.toLocaleDateString()}
 * Last modified: ${projectData.lastModified.toLocaleDateString()}
 * Board: ${projectData.boardType}
 ${projectData.description ? ` * Beschreibung: ${projectData.description}` : ''}
 ${projectData.metadata.author ? ` * Autor: ${projectData.metadata.author}` : ''}
 */

`

    return header + (projectData.generatedCode || '// No code generated')
  }

  /**
   * Generates README for exported projects
   */
  private generateReadme(projectData: ProjectData): string {
    return `# ${projectData.name}

${projectData.description || 'No description available.'}

## Project Information

- **Board:** ${projectData.boardType}
- **Created:** ${projectData.createdAt.toLocaleDateString()}
- **Last modified:** ${projectData.lastModified.toLocaleDateString()}
- **Version:** ${projectData.version}
${projectData.metadata.author ? `- **Autor:** ${projectData.metadata.author}` : ''}
${projectData.metadata.difficulty ? `- **Schwierigkeit:** ${projectData.metadata.difficulty}` : ''}
${projectData.metadata.estimatedTime ? `- **Estimated time:** ${projectData.metadata.estimatedTime} minutes` : ''}

## Installation

1. Open the .ino file in Arduino IDE
2. Select the appropriate board (${projectData.boardType})
3. Compile and upload the sketch to your Arduino

## Generated with ArduBlocks

This project was created with ArduBlocks - a visual programming environment for Arduino.
`
  }

  /**
   * Returns the current project
   */
  getCurrentProject(): ProjectData | null {
    return this.currentProject
  }

  /**
   * Returns the current file path
   */
  getCurrentFilePath(): string | null {
    return this.currentFilePath
  }

  /**
   * Checks if the current project has been modified
   */
  hasUnsavedChanges(currentData: ProjectData): boolean {
    if (!this.currentProject) {
      return true
    }

    // Simple comparison - in a real implementation this should be more robust
    return JSON.stringify(this.currentProject) !== JSON.stringify(currentData)
  }

  /**
   * Creates a backup copy of the current project
   */
  async createBackup(): Promise<SaveResult> {
    if (!this.currentProject || !this.currentFilePath) {
      return {
        success: false,
        error: 'No current project to backup'
      }
    }

    try {
      const backupPath = this.currentFilePath.replace('.abp', `_backup_${Date.now()}.abp`)
      return await this.saveProject(backupPath, this.currentProject)
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }
}
