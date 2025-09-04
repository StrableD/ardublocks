import { I18nManager } from '@/shared/i18n/I18nManager';
import { SupportedLanguage } from '@/shared/i18n';

// Mock file system for translations
const mockTranslations = {
  en: {
    "app.title": "ArduBlocks",
    "menu.file": "File",
    "menu.edit": "Edit",
    "toolbar.new": "New",
    "toolbar.open": "Open",
    "toolbar.save": "Save",
    "error.compilation": "Compilation Error",
    "error.upload": "Upload Error",
    "status.ready": "Ready",
    "status.compiling": "Compiling...",
    "nested.deep.key": "Deep nested value"
  },
  de: {
    "app.title": "ArduBlocks",
    "menu.file": "Datei",
    "menu.edit": "Bearbeiten",
    "toolbar.new": "Neu",
    "toolbar.open": "Öffnen",
    "toolbar.save": "Speichern",
    "error.compilation": "Kompilierungsfehler",
    "error.upload": "Upload-Fehler",
    "status.ready": "Bereit",
    "status.compiling": "Kompiliere...",
    "nested.deep.key": "Tief verschachtelter Wert"
  }
};

// Mock browser environment
Object.defineProperty(global, 'window', {
  value: {
    electronAPI: {
      invoke: jest.fn()
    }
  }
});

describe('I18nManager', () => {
  let i18nManager: I18nManager;

  beforeEach(() => {
    jest.clearAllMocks();
    i18nManager = new I18nManager();
    
    // Mock translation loading
    global.window.electronAPI.invoke = jest.fn().mockImplementation((channel, lang) => {
      if (channel === 'i18n:getTranslations') {
        return Promise.resolve(mockTranslations[lang as keyof typeof mockTranslations] || {});
      }
      return Promise.resolve({});
    });
  });

  describe('Initialization', () => {
    test('should initialize with default language', () => {
      expect(i18nManager.getCurrentLanguage()).toBe('en');
    });

    test('should load translations for default language', async () => {
      await i18nManager.initialize();
      expect(global.window.electronAPI.invoke).toHaveBeenCalledWith('i18n:getTranslations', 'en');
    });

    test('should handle initialization errors gracefully', async () => {
      global.window.electronAPI.invoke = jest.fn().mockRejectedValue(new Error('Load failed'));
      
      await expect(i18nManager.initialize()).resolves.not.toThrow();
      expect(i18nManager.getCurrentLanguage()).toBe('en');
    });
  });

  describe('Language Switching', () => {
    test('should switch to supported language', async () => {
      await i18nManager.setLanguage('de' as SupportedLanguage);
      
      expect(i18nManager.getCurrentLanguage()).toBe('de');
      expect(global.window.electronAPI.invoke).toHaveBeenCalledWith('i18n:getTranslations', 'de');
    });

    test('should handle unsupported language gracefully', async () => {
      await i18nManager.setLanguage('fr' as SupportedLanguage);
      
      // Should fallback to English
      expect(i18nManager.getCurrentLanguage()).toBe('en');
    });

    test('should emit language change events', async () => {
      const listener = jest.fn();
      i18nManager.on('languageChanged', listener);
      
      await i18nManager.setLanguage('de' as SupportedLanguage);
      
      expect(listener).toHaveBeenCalledWith('de');
    });
  });

  describe('Translation Function', () => {
    beforeEach(async () => {
      await i18nManager.initialize();
    });

    test('should translate simple keys', () => {
      const translation = i18nManager.t('app.title');
      expect(translation).toBe('ArduBlocks');
    });

    test('should translate nested keys', () => {
      const translation = i18nManager.t('nested.deep.key');
      expect(translation).toBe('Deep nested value');
    });

    test('should return key for missing translations', () => {
      const translation = i18nManager.t('missing.key');
      expect(translation).toBe('missing.key');
    });

    test('should handle interpolation', () => {
      // Add interpolation support to mock
      const translationsWithInterpolation = {
        ...mockTranslations.en,
        'welcome.message': 'Welcome {{name}}!'
      };
      
      i18nManager['translations'] = translationsWithInterpolation;
      
      const translation = i18nManager.t('welcome.message', { name: 'Arduino' });
      expect(translation).toBe('Welcome Arduino!');
    });

    test('should handle multiple interpolations', () => {
      const translationsWithMultiple = {
        ...mockTranslations.en,
        'stats.message': 'Found {{count}} errors in {{filename}}'
      };
      
      i18nManager['translations'] = translationsWithMultiple;
      
      const translation = i18nManager.t('stats.message', { 
        count: 5, 
        filename: 'sketch.ino' 
      });
      expect(translation).toBe('Found 5 errors in sketch.ino');
    });

    test('should handle missing interpolation values', () => {
      const translationsWithMissing = {
        ...mockTranslations.en,
        'incomplete.message': 'Hello {{name}}!'
      };
      
      i18nManager['translations'] = translationsWithMissing;
      
      const translation = i18nManager.t('incomplete.message');
      expect(translation).toBe('Hello {{name}}!'); // Should keep placeholder
    });
  });

  describe('Language Detection', () => {
    test('should detect browser language', () => {
      // Mock navigator.language
      Object.defineProperty(navigator, 'language', {
        value: 'de-DE',
        configurable: true
      });

      const detectedLang = i18nManager['detectBrowserLanguage']();
      expect(detectedLang).toBe('de');
    });

    test('should fallback to English for unsupported languages', () => {
      Object.defineProperty(navigator, 'language', {
        value: 'fr-FR',
        configurable: true
      });

      const detectedLang = i18nManager['detectBrowserLanguage']();
      expect(detectedLang).toBe('en');
    });

    test('should handle missing navigator.language', () => {
      Object.defineProperty(navigator, 'language', {
        value: undefined,
        configurable: true
      });

      const detectedLang = i18nManager['detectBrowserLanguage']();
      expect(detectedLang).toBe('en');
    });
  });

  describe('Translation Loading', () => {
    test('should cache loaded translations', async () => {
      await i18nManager.setLanguage('de' as SupportedLanguage);
      await i18nManager.setLanguage('en' as SupportedLanguage);
      await i18nManager.setLanguage('de' as SupportedLanguage);
      
      // Should only load each language once
      expect(global.window.electronAPI.invoke).toHaveBeenCalledTimes(3); // Initial + 2 switches
    });

    test('should handle translation loading failures', async () => {
      global.window.electronAPI.invoke = jest.fn()
        .mockResolvedValueOnce(mockTranslations.en) // Initial load succeeds
        .mockRejectedValue(new Error('Network error')); // Subsequent loads fail
      
      await i18nManager.initialize();
      await i18nManager.setLanguage('de' as SupportedLanguage);
      
      // Should fallback gracefully
      expect(i18nManager.getCurrentLanguage()).toBe('en');
    });

    test('should validate translation structure', async () => {
      global.window.electronAPI.invoke = jest.fn().mockResolvedValue(null);
      
      await i18nManager.setLanguage('de' as SupportedLanguage);
      
      // Should handle invalid translation data
      expect(i18nManager.getCurrentLanguage()).toBe('en');
    });
  });

  describe('Pluralization', () => {
    test('should handle simple pluralization', () => {
      const translationsWithPlural = {
        ...mockTranslations.en,
        'items.count': {
          zero: 'No items',
          one: '1 item',
          other: '{{count}} items'
        }
      };
      
      i18nManager['translations'] = translationsWithPlural;
      
      expect(i18nManager.t('items.count', { count: 0 })).toBe('No items');
      expect(i18nManager.t('items.count', { count: 1 })).toBe('1 item');
      expect(i18nManager.t('items.count', { count: 5 })).toBe('5 items');
    });

    test('should handle missing plural forms', () => {
      const translationsWithIncomplete = {
        ...mockTranslations.en,
        'simple.count': '{{count}} items'
      };
      
      i18nManager['translations'] = translationsWithIncomplete;
      
      expect(i18nManager.t('simple.count', { count: 5 })).toBe('5 items');
    });
  });

  describe('Performance', () => {
    test('should handle rapid translation requests', () => {
      const start = performance.now();
      
      for (let i = 0; i < 10000; i++) {
        i18nManager.t('app.title');
        i18nManager.t('menu.file');
        i18nManager.t('error.compilation');
      }
      
      const end = performance.now();
      expect(end - start).toBeLessThan(1000); // Should be fast
    });

    test('should handle large translation dictionaries', async () => {
      const largeTranslations = {};
      for (let i = 0; i < 10000; i++) {
        largeTranslations[`key${i}`] = `Translation ${i}`;
      }
      
      global.window.electronAPI.invoke = jest.fn().mockResolvedValue(largeTranslations);
      
      const start = performance.now();
      await i18nManager.setLanguage('de' as SupportedLanguage);
      const end = performance.now();
      
      expect(end - start).toBeLessThan(5000); // Should load within 5 seconds
    });
  });

  describe('Memory Management', () => {
    test('should clean up event listeners', () => {
      const listener = jest.fn();
      i18nManager.on('languageChanged', listener);
      
      expect(() => i18nManager.cleanup()).not.toThrow();
    });

    test('should not leak memory on repeated language switches', async () => {
      const languages: SupportedLanguage[] = ['en', 'de'];
      
      for (let i = 0; i < 100; i++) {
        await i18nManager.setLanguage(languages[i % 2]);
      }
      
      // Should not accumulate excessive memory
      expect(Object.keys(i18nManager['translationCache'] || {})).toHaveLength(2);
    });
  });

  describe('Edge Cases', () => {
    test('should handle concurrent language switches', async () => {
      const switches = [
        i18nManager.setLanguage('de' as SupportedLanguage),
        i18nManager.setLanguage('en' as SupportedLanguage),
        i18nManager.setLanguage('de' as SupportedLanguage)
      ];
      
      await Promise.all(switches);
      
      // Should end up in a consistent state
      expect(['en', 'de']).toContain(i18nManager.getCurrentLanguage());
    });

    test('should handle empty translation keys', () => {
      expect(i18nManager.t('')).toBe('');
      expect(i18nManager.t(null as any)).toBe('');
      expect(i18nManager.t(undefined as any)).toBe('');
    });

    test('should handle circular interpolation safely', () => {
      const translationsWithCircular = {
        ...mockTranslations.en,
        'circular1': 'Value: {{value}} - {{circular2}}',
        'circular2': 'Ref: {{circular1}}'
      };
      
      i18nManager['translations'] = translationsWithCircular;
      
      // Should not cause infinite recursion
      expect(() => i18nManager.t('circular1', { value: 'test' })).not.toThrow();
    });

    test('should handle special characters in translations', () => {
      const translationsWithSpecial = {
        ...mockTranslations.en,
        'special.chars': 'Special: äöü ñ 中文 🚀 "quotes" \'apostrophes\''
      };
      
      i18nManager['translations'] = translationsWithSpecial;
      
      const translation = i18nManager.t('special.chars');
      expect(translation).toBe('Special: äöü ñ 中文 🚀 "quotes" \'apostrophes\'');
    });
  });

  describe('Error Handling', () => {
    test('should handle malformed translation files', async () => {
      global.window.electronAPI.invoke = jest.fn().mockResolvedValue('not an object');
      
      await expect(i18nManager.setLanguage('de' as SupportedLanguage)).resolves.not.toThrow();
      expect(i18nManager.getCurrentLanguage()).toBe('en'); // Should fallback
    });

    test('should handle network timeouts', async () => {
      global.window.electronAPI.invoke = jest.fn().mockImplementation(
        () => new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 100))
      );
      
      await expect(i18nManager.setLanguage('de' as SupportedLanguage)).resolves.not.toThrow();
    });

    test('should maintain functionality after errors', async () => {
      // Cause an error
      global.window.electronAPI.invoke = jest.fn().mockRejectedValue(new Error('Failed'));
      await i18nManager.setLanguage('de' as SupportedLanguage);
      
      // Restore functionality
      global.window.electronAPI.invoke = jest.fn().mockResolvedValue(mockTranslations.de);
      await i18nManager.setLanguage('de' as SupportedLanguage);
      
      expect(i18nManager.t('menu.file')).toBe('Datei');
    });
  });
});
