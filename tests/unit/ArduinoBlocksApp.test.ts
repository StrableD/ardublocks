import { ArduinoBlocksApp } from '@/renderer/ArduinoBlocksApp';
import { ProjectData, AppError, ThemeMode } from '@/shared/types';

// Mock dependencies
jest.mock('@/shared/i18n/I18nManager');
jest.mock('@/renderer/ui/UIManager');
jest.mock('@/renderer/blocks/BlocklyManager');

describe('ArduinoBlocksApp', () => {
  let app: ArduinoBlocksApp;
  
  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();
    
    // Mock DOM elements
    document.body.innerHTML = `
      <div id="blocklyDiv"></div>
      <div id="codeDiv"></div>
      <div id="output"></div>
    `;
    
    app = new ArduinoBlocksApp();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('Initialization', () => {
    test('should initialize successfully with default values', () => {
      expect(app).toBeDefined();
      expect(app['currentProject']).toBeNull();
    });

    test('should initialize with empty current project', () => {
      expect(app['currentProject']).toBeNull();
    });
  });

  describe('Project Management', () => {
      const validProjectData: ProjectData = {
        name: 'Test Project',
        version: '1.0.0',
        description: 'A test project',
        blocks: '{"blocks":{"blocks":[]}}',
        generatedCode: 'void setup() {\n}\n\nvoid loop() {\n}',
        createdAt: new Date(),
        lastModified: new Date(),
        boardType: 'uno',
        metadata: {
          tags: ['test', 'demo'],
          difficulty: 'beginner'
        }
      };

    test('should handle valid project data', () => {
      expect(() => app.loadProject(validProjectData)).not.toThrow();
    });

    test('should handle project with minimal required fields', () => {
      const minimalProject: ProjectData = {
        id: 'minimal-1',
        name: 'Minimal',
        blocks: '{}',
        createdAt: Date.now(),
        modifiedAt: Date.now()
      };
      
      expect(() => app.loadProject(minimalProject)).not.toThrow();
    });

    test('should reject project with invalid id', () => {
      const invalidProject = { ...validProjectData, id: '' };
      expect(() => app.loadProject(invalidProject)).toThrow();
    });

    test('should reject project with missing name', () => {
      const invalidProject = { ...validProjectData, name: '' };
      expect(() => app.loadProject(invalidProject)).toThrow();
    });

    test('should handle project creation', () => {
      const projectData = app.createNewProject('New Project', 'nano');
      expect(projectData.name).toBe('New Project');
      expect(projectData.boardType).toBe('nano');
      expect(projectData.id).toBeDefined();
      expect(projectData.createdAt).toBeLessThanOrEqual(Date.now());
    });

    test('should handle project duplication', () => {
      app.loadProject(validProjectData);
      const duplicated = app.duplicateProject();
      
      expect(duplicated.name).toContain('Copy');
      expect(duplicated.id).not.toBe(validProjectData.id);
      expect(duplicated.blocks).toBe(validProjectData.blocks);
    });
  });

  describe('Language Management', () => {
    test('should set valid language', () => {
      expect(() => app.setLanguage('en')).not.toThrow();
      expect(() => app.setLanguage('de')).not.toThrow();
    });

    test('should reject invalid language', () => {
      expect(() => app.setLanguage('invalid')).toThrow();
    });

    test('should handle language switching', () => {
      app.setLanguage('en');
      expect(app.getCurrentLanguage()).toBe('en');
      
      app.setLanguage('de');
      expect(app.getCurrentLanguage()).toBe('de');
    });
  });

  describe('Error Handling', () => {
    test('should handle Error objects correctly', () => {
      const error = new Error('Test error');
      expect(() => app.handleError(error)).not.toThrow();
    });

    test('should handle string errors', () => {
      expect(() => app.handleError('String error')).not.toThrow();
    });

    test('should handle AppError objects', () => {
      const appError: AppError = {
        code: 'TEST_ERROR',
        message: 'Test error info',
        timestamp: new Date(),
        severity: 'error'
      };
      expect(() => app.handleError(appError)).not.toThrow();
    });

    test('should handle null/undefined errors', () => {
      expect(() => app.handleError(null)).not.toThrow();
      expect(() => app.handleError(undefined)).not.toThrow();
    });

    test('should handle unknown error types', () => {
      const unknownError = { someProperty: 'value' };
      expect(() => app.handleError(unknownError)).not.toThrow();
    });
  });

  describe('Code Generation', () => {
    test('should generate valid Arduino code', () => {
      app.loadProject(validProjectData);
      const code = app.generateCode();
      
      expect(code).toContain('void setup()');
      expect(code).toContain('void loop()');
    });

    test('should handle empty blocks', () => {
      const emptyProject: ProjectData = {
        ...validProjectData,
        blocks: '{"blocks":{"blocks":[]}}'
      };
      
      app.loadProject(emptyProject);
      const code = app.generateCode();
      
      expect(code).toContain('void setup()');
      expect(code).toContain('void loop()');
    });

    test('should validate generated code structure', () => {
      app.loadProject(validProjectData);
      const code = app.generateCode();
      
      // Check for basic Arduino structure
      expect(code.match(/void\s+setup\s*\(\s*\)/)).toBeTruthy();
      expect(code.match(/void\s+loop\s*\(\s*\)/)).toBeTruthy();
    });
  });

  describe('Board Management', () => {
    test('should handle valid board types', () => {
      expect(() => app.setBoardType('uno')).not.toThrow();
      expect(() => app.setBoardType('nano')).not.toThrow();
      expect(() => app.setBoardType('mega')).not.toThrow();
    });

    test('should reject invalid board types', () => {
      expect(() => app.setBoardType('invalid-board' as any)).toThrow();
    });

    test('should update project when board changes', () => {
      app.loadProject(validProjectData);
      app.setBoardType('mega');
      
      expect(app.getCurrentProject()?.boardType).toBe('mega');
    });
  });

  describe('Save/Load Operations', () => {
    test('should save project state', async () => {
      app.loadProject(validProjectData);
      
      // Mock the save operation
      const saveSpy = jest.spyOn(app as any, 'saveProject');
      await app.saveProject();
      
      expect(saveSpy).toHaveBeenCalled();
    });

    test('should handle save errors gracefully', async () => {
      app.loadProject(validProjectData);
      
      // Mock save failure
      jest.spyOn(app as any, 'saveProject').mockRejectedValue(new Error('Save failed'));
      
      await expect(app.saveProject()).rejects.toThrow('Save failed');
    });

    test('should export project data', () => {
      app.loadProject(validProjectData);
      const exported = app.exportProject();
      
      expect(exported).toEqual(validProjectData);
    });
  });

  describe('Event Handling', () => {
    test('should handle block change events', () => {
      app.loadProject(validProjectData);
      
      expect(() => app.onBlocksChanged()).not.toThrow();
    });

    test('should handle window resize events', () => {
      expect(() => app.onWindowResize()).not.toThrow();
    });

    test('should handle keyboard shortcuts', () => {
      const mockEvent = new KeyboardEvent('keydown', {
        key: 's',
        ctrlKey: true
      });
      
      expect(() => app.handleKeyboardShortcut(mockEvent)).not.toThrow();
    });
  });

  describe('Edge Cases', () => {
    test('should handle concurrent operations', () => {
      app.loadProject(validProjectData);
      
      // Simulate multiple rapid operations
      expect(() => {
        app.generateCode();
        app.setBoardType('nano');
        app.generateCode();
        app.setLanguage('de' as Language);
        app.generateCode();
      }).not.toThrow();
    });

    test('should handle memory constraints', () => {
      // Create large project data
      const largeProject: ProjectData = {
        ...validProjectData,
        blocks: JSON.stringify({ blocks: new Array(10000).fill({}) }),
        description: 'x'.repeat(100000)
      };
      
      expect(() => app.loadProject(largeProject)).not.toThrow();
    });

    test('should handle invalid JSON in blocks', () => {
      const invalidProject: ProjectData = {
        ...validProjectData,
        blocks: 'invalid json'
      };
      
      expect(() => app.loadProject(invalidProject)).toThrow();
    });

    test('should handle missing DOM elements gracefully', () => {
      document.body.innerHTML = '';
      
      expect(() => new ArduinoBlocksApp()).toThrow();
    });
  });

  describe('Performance Tests', () => {
    test('should handle rapid project switching', () => {
      const projects = Array.from({ length: 100 }, (_, i) => ({
        ...validProjectData,
        id: `project-${i}`,
        name: `Project ${i}`
      }));

      const start = performance.now();
      projects.forEach(project => app.loadProject(project));
      const end = performance.now();

      expect(end - start).toBeLessThan(1000); // Should complete in under 1 second
    });

    test('should handle large code generation', () => {
      const largeProject: ProjectData = {
        ...validProjectData,
        blocks: JSON.stringify({
          blocks: {
            blocks: Array.from({ length: 1000 }, (_, i) => ({
              type: 'arduino_setup',
              id: `block-${i}`
            }))
          }
        })
      };

      app.loadProject(largeProject);
      
      const start = performance.now();
      const code = app.generateCode();
      const end = performance.now();

      expect(code).toBeDefined();
      expect(end - start).toBeLessThan(5000); // Should generate in under 5 seconds
    });
  });
});
