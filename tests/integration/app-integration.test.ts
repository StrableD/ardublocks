import { ArduinoBlocksApp } from '@/renderer/ArduinoBlocksApp';
import { I18nManager } from '@/shared/i18n/I18nManager';

/**
 * Integration tests for the complete ArduBlocks application
 * These tests verify that all components work together correctly
 */
describe('ArduBlocks Integration Tests', () => {
  let app: ArduinoBlocksApp;

  beforeEach(() => {
    // Setup DOM
    document.body.innerHTML = `
      <div id="blocklyDiv"></div>
      <div id="codeDiv"></div>
      <div id="output"></div>
      <div class="toolbar">
        <button id="newBtn">New</button>
        <button id="openBtn">Open</button>
        <button id="saveBtn">Save</button>
        <button id="compileBtn">Compile</button>
        <button id="uploadBtn">Upload</button>
      </div>
      <div class="statusbar">
        <span id="status">Ready</span>
      </div>
      <div class="menubar">
        <div class="menu">File</div>
        <div class="menu">Edit</div>
      </div>
    `;

    // Mock console to reduce noise
    jest.spyOn(console, 'log').mockImplementation();
    jest.spyOn(console, 'error').mockImplementation();
    
    app = new ArduinoBlocksApp();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    jest.restoreAllMocks();
  });

  describe('Application Lifecycle', () => {
    test('should initialize all components successfully', async () => {
      expect(app).toBeDefined();
      expect(app['blocklyManager']).toBeDefined();
      expect(app['currentLanguage']).toBe('de');
    });

    test('should handle complete project workflow', async () => {
      // Mock IPC responses for project operations
      const mockElectronAPI = global.window.electronAPI as any;
      mockElectronAPI.invoke = jest.fn()
        .mockResolvedValueOnce({ success: true }) // newProject
        .mockResolvedValueOnce({ success: true }) // saveProject
        .mockResolvedValueOnce({ 
          success: true, 
          output: 'Compilation successful' 
        }) // compileCode
        .mockResolvedValueOnce({ 
          success: true, 
          output: 'Upload successful' 
        }); // uploadCode

      // Create new project
      await app['newProject']();
      
      // Generate some code
      app['generateCode']();
      
      // Save project
      await app['saveProject']();
      
      // Compile code
      await app['compileCode']();
      
      // Upload code
      await app['uploadCode']();

      expect(mockElectronAPI.invoke).toHaveBeenCalledTimes(4);
    });

    test('should handle language switching with UI updates', async () => {
      const updateToolbarSpy = jest.spyOn(app as any, 'updateToolbar');
      const updateMenusSpy = jest.spyOn(app as any, 'updateMenus');
      
      await app['changeLanguage']('en');
      
      expect(app['currentLanguage']).toBe('en');
      expect(updateToolbarSpy).toHaveBeenCalled();
      expect(updateMenusSpy).toHaveBeenCalled();
    });
  });

  describe('Error Handling Integration', () => {
    test('should handle cascading errors gracefully', async () => {
      const mockElectronAPI = global.window.electronAPI as any;
      mockElectronAPI.invoke = jest.fn().mockRejectedValue(new Error('System failure'));
      
      // Multiple operations should fail gracefully
      await expect(app['compileCode']()).rejects.toThrow('System failure');
      await expect(app['uploadCode']()).rejects.toThrow('System failure');
      await expect(app['saveProject']()).rejects.toThrow('System failure');
      
      // App should still be functional
      expect(() => app['generateCode']()).not.toThrow();
      expect(() => app['updateToolbar']()).not.toThrow();
    });

    test('should recover from temporary failures', async () => {
      const mockElectronAPI = global.window.electronAPI as any;
      
      // First call fails, second succeeds
      mockElectronAPI.invoke = jest.fn()
        .mockRejectedValueOnce(new Error('Temporary failure'))
        .mockResolvedValueOnce({ success: true, output: 'Success' });
      
      // First attempt fails
      await expect(app['compileCode']()).rejects.toThrow('Temporary failure');
      
      // Second attempt succeeds
      await expect(app['compileCode']()).resolves.not.toThrow();
    });
  });

  describe('Performance Integration', () => {
    test('should handle rapid user interactions', async () => {
      const mockElectronAPI = global.window.electronAPI as any;
      mockElectronAPI.invoke = jest.fn().mockResolvedValue({ success: true });
      
      const start = performance.now();
      
      // Simulate rapid user actions
      const actions = [];
      for (let i = 0; i < 50; i++) {
        actions.push(app['generateCode']());
        actions.push(app['updateToolbar']());
        actions.push(app['updateStatusbar']());
      }
      
      await Promise.all(actions.filter(action => action instanceof Promise));
      
      const end = performance.now();
      expect(end - start).toBeLessThan(2000); // Should complete in under 2 seconds
    });

    test('should maintain responsiveness under load', async () => {
      // Simulate heavy computation
      const blocklyManager = app['blocklyManager'];
      jest.spyOn(blocklyManager, 'generateCode').mockImplementation(() => {
        // Simulate expensive operation
        const largeString = 'x'.repeat(100000);
        return `void setup() {\n  // ${largeString}\n}\nvoid loop() {}`;
      });
      
      const start = performance.now();
      
      for (let i = 0; i < 100; i++) {
        app['generateCode']();
      }
      
      const end = performance.now();
      expect(end - start).toBeLessThan(5000); // Should complete within reasonable time
    });
  });

  describe('State Consistency', () => {
    test('should maintain consistent state across operations', async () => {
      const mockElectronAPI = global.window.electronAPI as any;
      mockElectronAPI.invoke = jest.fn().mockResolvedValue({ success: true });
      
      const initialLanguage = app['currentLanguage'];
      const initialPath = app['projectPath'];
      
      // Perform various operations
      await app['newProject']();
      app['generateCode']();
      await app['changeLanguage']('en');
      app['updateToolbar']();
      
      // State should be predictable
      expect(app['currentLanguage']).toBe('en');
      expect(typeof app['projectPath']).toBe('string');
      expect(app['isArduinoConnected']).toBe(false);
    });

    test('should handle concurrent state modifications', async () => {
      const mockElectronAPI = global.window.electronAPI as any;
      mockElectronAPI.invoke = jest.fn().mockResolvedValue({ success: true });
      
      // Start multiple async operations simultaneously
      const operations = [
        app['changeLanguage']('en'),
        app['newProject'](),
        app['saveProject']()
      ];
      
      await Promise.all(operations);
      
      // Should end up in a consistent state
      expect(['en', 'de']).toContain(app['currentLanguage']);
      expect(typeof app['projectPath']).toBe('string');
    });
  });

  describe('Event System Integration', () => {
    test('should handle event propagation correctly', () => {
      const resizeHandler = jest.spyOn(app as any, 'onWindowResize');
      const keyboardHandler = jest.spyOn(app as any, 'handleKeyboardShortcuts');
      
      // Simulate window resize
      window.dispatchEvent(new Event('resize'));
      
      // Simulate keyboard shortcut
      const keyEvent = new KeyboardEvent('keydown', {
        key: 's',
        ctrlKey: true
      });
      document.dispatchEvent(keyEvent);
      
      expect(resizeHandler).toHaveBeenCalled();
      expect(keyboardHandler).toHaveBeenCalled();
    });

    test('should cleanup event listeners properly', () => {
      const removeEventListenerSpy = jest.spyOn(window, 'removeEventListener');
      
      app['cleanup']();
      
      expect(removeEventListenerSpy).toHaveBeenCalled();
    });
  });

  describe('UI Integration', () => {
    test('should update UI elements consistently', () => {
      const toolbar = document.querySelector('.toolbar');
      const statusbar = document.querySelector('.statusbar');
      const menubar = document.querySelector('.menubar');
      
      expect(toolbar).toBeTruthy();
      expect(statusbar).toBeTruthy();
      expect(menubar).toBeTruthy();
      
      // UI updates should not throw
      expect(() => app['updateToolbar']()).not.toThrow();
      expect(() => app['updateStatusbar']()).not.toThrow();
      expect(() => app['updateMenus']()).not.toThrow();
    });

    test('should handle missing UI elements gracefully', () => {
      // Remove all UI elements
      document.body.innerHTML = '';
      
      // Operations should still work without crashing
      expect(() => app['updateToolbar']()).not.toThrow();
      expect(() => app['updateStatusbar']()).not.toThrow();
      expect(() => app['updateMenus']()).not.toThrow();
    });
  });

  describe('Memory Management', () => {
    test('should not leak memory during normal operations', () => {
      const initialHeap = (performance as any).memory?.usedJSHeapSize || 0;
      
      // Perform many operations
      for (let i = 0; i < 1000; i++) {
        app['generateCode']();
        app['updateToolbar']();
        app['updateStatusbar']();
      }
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      const finalHeap = (performance as any).memory?.usedJSHeapSize || 0;
      
      // Memory usage should not grow excessively
      if (initialHeap > 0 && finalHeap > 0) {
        const growth = finalHeap - initialHeap;
        expect(growth).toBeLessThan(10 * 1024 * 1024); // Less than 10MB growth
      }
    });

    test('should cleanup resources on application exit', () => {
      const blocklyManager = app['blocklyManager'];
      const cleanupSpy = jest.spyOn(blocklyManager, 'cleanup').mockImplementation();
      
      app['cleanup']();
      
      expect(cleanupSpy).toHaveBeenCalled();
    });
  });

  describe('Edge Case Integration', () => {
    test('should handle rapid language switching', async () => {
      const languages = ['en', 'de', 'en', 'de'];
      
      for (const lang of languages) {
        await app['changeLanguage'](lang);
        expect(app['currentLanguage']).toBe(lang);
      }
    });

    test('should handle extreme DOM manipulation', () => {
      // Add many elements
      for (let i = 0; i < 1000; i++) {
        const div = document.createElement('div');
        div.id = `test-element-${i}`;
        document.body.appendChild(div);
      }
      
      // Operations should still work
      expect(() => app['updateToolbar']()).not.toThrow();
      expect(() => app['generateCode']()).not.toThrow();
      
      // Clean up
      document.body.innerHTML = '';
    });

    test('should handle network disconnection scenarios', async () => {
      const mockElectronAPI = global.window.electronAPI as any;
      
      // Simulate network timeout
      mockElectronAPI.invoke = jest.fn().mockImplementation(
        () => new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Network timeout')), 1000)
        )
      );
      
      // Operations should timeout gracefully
      await expect(app['compileCode']()).rejects.toThrow('Network timeout');
      
      // App should remain functional
      expect(() => app['generateCode']()).not.toThrow();
    });
  });
});
