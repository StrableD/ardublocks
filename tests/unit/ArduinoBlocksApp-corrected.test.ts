import { ArduinoBlocksApp } from '@/renderer/ArduinoBlocksApp';
import { ProjectData, AppError } from '@/shared/types';

// Mock dependencies
jest.mock('@/shared/i18n/I18nManager');
jest.mock('@/renderer/ui/UIManager');
jest.mock('@/renderer/blocks/BlocklyManager');
jest.mock('@/renderer/blockly/BlocklyManager');

// Mock Electron IPC
const mockIpcRenderer = {
  invoke: jest.fn(),
  on: jest.fn(),
  removeAllListeners: jest.fn()
};
(global as any).window = {
  electronAPI: mockIpcRenderer
};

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
      <div class="toolbar"></div>
      <div class="statusbar"></div>
    `;
    
    // Mock console methods to avoid noise in tests
    jest.spyOn(console, 'log').mockImplementation();
    jest.spyOn(console, 'error').mockImplementation();
    
    app = new ArduinoBlocksApp();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    jest.restoreAllMocks();
  });

  describe('Initialization', () => {
    test('should initialize successfully with default values', () => {
      expect(app).toBeDefined();
      expect(app['currentLanguage']).toBeDefined();
    });

    test('should initialize with default language', () => {
      expect(app['currentLanguage']).toBe('de');
    });

    test('should initialize with empty project path', () => {
      expect(app['projectPath']).toBe('');
    });

    test('should initialize Arduino connection as false', () => {
      expect(app['isArduinoConnected']).toBe(false);
    });
  });

  describe('Language Management', () => {
    test('should handle language change', async () => {
      await expect(app['changeLanguage']('en')).resolves.not.toThrow();
    });

    test('should update UI after language change', async () => {
      const updateSpy = jest.spyOn(app as any, 'updateToolbar');
      await app['changeLanguage']('en');
      expect(updateSpy).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    test('should handle Error objects correctly', () => {
      const error = new Error('Test error');
      expect(() => app['showError']('Test Title', error.message)).not.toThrow();
    });

    test('should handle string errors', () => {
      expect(() => app['showError']('Test Title', 'String error')).not.toThrow();
    });

    test('should handle unknown error types gracefully', () => {
      expect(() => app['showError']('Test Title', 'Unknown error')).not.toThrow();
    });
  });

  describe('Code Generation', () => {
    test('should generate code without errors', () => {
      expect(() => app['generateCode']()).not.toThrow();
    });

    test('should call blockly manager for code generation', () => {
      const blocklyManager = app['blocklyManager'];
      const generateSpy = jest.spyOn(blocklyManager, 'generateCode').mockReturnValue('test code');
      
      app['generateCode']();
      expect(generateSpy).toHaveBeenCalled();
    });
  });

  describe('Project Management', () => {
    test('should handle new project creation', async () => {
      mockIpcRenderer.invoke.mockResolvedValue({ success: true });
      await expect(app['newProject']()).resolves.not.toThrow();
    });

    test('should handle project opening', async () => {
      mockIpcRenderer.invoke.mockResolvedValue({ 
        success: true, 
        filePath: '/path/to/project.abp',
        projectData: {
          name: 'Test Project',
          version: '1.0.0',
          blocks: '<xml></xml>',
          createdAt: new Date(),
          lastModified: new Date(),
          metadata: {}
        }
      });
      
      await expect(app['openProject']()).resolves.not.toThrow();
    });

    test('should handle project saving', async () => {
      mockIpcRenderer.invoke.mockResolvedValue({ success: true });
      await expect(app['saveProject']()).resolves.not.toThrow();
    });

    test('should handle save errors gracefully', async () => {
      mockIpcRenderer.invoke.mockRejectedValue(new Error('Save failed'));
      await expect(app['saveProject']()).rejects.toThrow('Save failed');
    });
  });

  describe('Arduino Operations', () => {
    test('should handle code compilation', async () => {
      mockIpcRenderer.invoke.mockResolvedValue({ 
        success: true, 
        output: 'Compilation successful' 
      });
      
      await expect(app['compileCode']()).resolves.not.toThrow();
    });

    test('should handle compilation errors', async () => {
      mockIpcRenderer.invoke.mockResolvedValue({ 
        success: false, 
        error: 'Compilation failed' 
      });
      
      await expect(app['compileCode']()).resolves.not.toThrow();
    });

    test('should handle code upload', async () => {
      mockIpcRenderer.invoke.mockResolvedValue({ 
        success: true, 
        output: 'Upload successful' 
      });
      
      await expect(app['uploadCode']()).resolves.not.toThrow();
    });

    test('should handle upload errors', async () => {
      mockIpcRenderer.invoke.mockResolvedValue({ 
        success: false, 
        error: 'Upload failed' 
      });
      
      await expect(app['uploadCode']()).resolves.not.toThrow();
    });

    test('should open serial monitor', async () => {
      mockIpcRenderer.invoke.mockResolvedValue({ success: true });
      await expect(app['openSerialMonitor']()).resolves.not.toThrow();
    });
  });

  describe('Event Handling', () => {
    test('should handle blockly change events', () => {
      expect(() => app['onBlocklyChanged']()).not.toThrow();
    });

    test('should handle window resize events', () => {
      expect(() => app['onWindowResize']()).not.toThrow();
    });

    test('should handle keyboard shortcuts', () => {
      const mockEvent = new KeyboardEvent('keydown', {
        key: 's',
        ctrlKey: true
      });
      
      expect(() => app['handleKeyboardShortcuts'](mockEvent)).not.toThrow();
    });

    test('should handle Ctrl+N for new project', () => {
      const newProjectSpy = jest.spyOn(app as any, 'newProject').mockImplementation();
      const mockEvent = new KeyboardEvent('keydown', {
        key: 'n',
        ctrlKey: true
      });
      
      app['handleKeyboardShortcuts'](mockEvent);
      expect(newProjectSpy).toHaveBeenCalled();
    });

    test('should handle Ctrl+O for open project', () => {
      const openProjectSpy = jest.spyOn(app as any, 'openProject').mockImplementation();
      const mockEvent = new KeyboardEvent('keydown', {
        key: 'o',
        ctrlKey: true
      });
      
      app['handleKeyboardShortcuts'](mockEvent);
      expect(openProjectSpy).toHaveBeenCalled();
    });

    test('should handle Ctrl+S for save project', () => {
      const saveProjectSpy = jest.spyOn(app as any, 'saveProject').mockImplementation();
      const mockEvent = new KeyboardEvent('keydown', {
        key: 's',
        ctrlKey: true
      });
      
      app['handleKeyboardShortcuts'](mockEvent);
      expect(saveProjectSpy).toHaveBeenCalled();
    });
  });

  describe('UI Updates', () => {
    test('should update toolbar', () => {
      expect(() => app['updateToolbar']()).not.toThrow();
    });

    test('should update statusbar', () => {
      expect(() => app['updateStatusbar']()).not.toThrow();
    });

    test('should update menus', () => {
      expect(() => app['updateMenus']()).not.toThrow();
    });

    test('should show generated code', () => {
      const code = 'void setup() {}\nvoid loop() {}';
      expect(() => app['showGeneratedCode'](code)).not.toThrow();
    });
  });

  describe('Utility Methods', () => {
    test('should check for unsaved changes', () => {
      const result = app['hasUnsavedChanges']();
      expect(typeof result).toBe('boolean');
    });

    test('should show success messages', () => {
      expect(() => app['showSuccess']('Test success')).not.toThrow();
    });

    test('should show notifications', () => {
      expect(() => app['showNotification']('Test notification', 'info')).not.toThrow();
      expect(() => app['showNotification']('Test success', 'success')).not.toThrow();
      expect(() => app['showNotification']('Test error', 'error')).not.toThrow();
    });

    test('should cleanup resources', () => {
      expect(() => app['cleanup']()).not.toThrow();
    });
  });

  describe('Edge Cases', () => {
    test('should handle concurrent operations', async () => {
      mockIpcRenderer.invoke.mockResolvedValue({ success: true });
      
      // Simulate multiple rapid operations
      const promises = [
        app['compileCode'](),
        app['saveProject'](),
        app['generateCode']()
      ];
      
      await expect(Promise.all(promises)).resolves.not.toThrow();
    });

    test('should handle missing DOM elements gracefully', () => {
      document.body.innerHTML = '';
      
      // These should not throw even with missing DOM elements
      expect(() => app['updateToolbar']()).not.toThrow();
      expect(() => app['updateStatusbar']()).not.toThrow();
    });

    test('should handle IPC failures gracefully', async () => {
      mockIpcRenderer.invoke.mockRejectedValue(new Error('IPC failed'));
      
      await expect(app['compileCode']()).rejects.toThrow('IPC failed');
    });

    test('should handle invalid language codes', async () => {
      mockIpcRenderer.invoke.mockResolvedValue({ success: false });
      await expect(app['changeLanguage']('invalid')).resolves.not.toThrow();
    });
  });

  describe('Performance Tests', () => {
    test('should handle rapid UI updates', () => {
      const start = performance.now();
      
      for (let i = 0; i < 100; i++) {
        app['updateToolbar']();
        app['updateStatusbar']();
        app['updateMenus']();
      }
      
      const end = performance.now();
      expect(end - start).toBeLessThan(1000); // Should complete in under 1 second
    });

    test('should handle rapid code generation', () => {
      const blocklyManager = app['blocklyManager'];
      jest.spyOn(blocklyManager, 'generateCode').mockReturnValue('test code');
      
      const start = performance.now();
      
      for (let i = 0; i < 1000; i++) {
        app['generateCode']();
      }
      
      const end = performance.now();
      expect(end - start).toBeLessThan(5000); // Should generate in under 5 seconds
    });
  });

  describe('Error Recovery', () => {
    test('should recover from blockly initialization errors', () => {
      const blocklyManager = app['blocklyManager'];
      jest.spyOn(blocklyManager, 'initialize').mockRejectedValue(new Error('Init failed'));
      
      expect(() => app['initializeApp']()).not.toThrow();
    });

    test('should handle network failures gracefully', async () => {
      mockIpcRenderer.invoke.mockRejectedValue(new Error('Network error'));
      
      await expect(app['compileCode']()).rejects.toThrow('Network error');
    });

    test('should maintain state consistency on errors', async () => {
      const initialLanguage = app['currentLanguage'];
      mockIpcRenderer.invoke.mockRejectedValue(new Error('Language change failed'));
      
      try {
        await app['changeLanguage']('en');
      } catch (error) {
        // Language should remain unchanged on error
        expect(app['currentLanguage']).toBe(initialLanguage);
      }
    });
  });
});
