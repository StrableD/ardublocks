import { describe, test, expect, beforeEach, vi } from 'vitest'
import { i18nManager, setLanguage, getCurrentLanguage, t, hasTranslation } from '../../src/shared/i18n/I18nManager'

describe('I18nManager', () => {
  beforeEach(() => {
    // Reset to default state
    setLanguage('en')
  })

  describe('Language Management', () => {
    test('should set and get current language', () => {
      setLanguage('de')
      expect(getCurrentLanguage()).toBe('de')
      
      setLanguage('en')
      expect(getCurrentLanguage()).toBe('en')
    })

    test('should handle invalid language gracefully', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      
      // Should fallback to English for invalid language
      setLanguage('fr' as any)
      expect(getCurrentLanguage()).toBe('en')
      
      consoleSpy.mockRestore()
    })

    test('should return available languages', () => {
      const languages = i18nManager.getAvailableLanguages()
      expect(languages).toContain('en')
      expect(languages).toContain('de')
    })
  })

  describe('Translation Function', () => {
    test('should translate simple keys', () => {
      setLanguage('en')
      // Mock fetch for translations
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          app: { title: 'ArduBlocks' },
          status: { ready: 'Ready' }
        })
      })

      expect(t('app.title')).toBe('ArduBlocks')
      expect(t('status.ready')).toBe('Ready')
    })

    test('should return key if translation not found', () => {
      const key = 'nonexistent.key'
      expect(t(key)).toBe(key)
    })

    test('should handle nested translations', () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          menu: {
            file: {
              new: 'New Project',
              open: 'Open Project'
            }
          }
        })
      })

      expect(t('menu.file.new')).toBe('New Project')
      expect(t('menu.file.open')).toBe('Open Project')
    })

    test('should interpolate parameters', () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          messages: {
            welcome: 'Welcome, {{name}}!'
          }
        })
      })

      expect(t('messages.welcome', { name: 'John' })).toBe('Welcome, John!')
    })

    test('should fallback to English if translation missing in current language', () => {
      setLanguage('de')
      
      global.fetch = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            app: { title: 'ArduBlocks' }
            // Missing some keys in German
          })
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            app: { title: 'ArduBlocks' },
            status: { ready: 'Ready' } // Available in English
          })
        })

      expect(t('status.ready')).toBe('Ready') // Should fallback to English
    })
  })

  describe('Translation Checking', () => {
    test('should check if translation exists', () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          app: { title: 'ArduBlocks' }
        })
      })

      expect(hasTranslation('app.title')).toBe(true)
      expect(hasTranslation('nonexistent.key')).toBe(false)
    })

    test('should check translation existence for specific language', () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          app: { title: 'ArduBlocks' }
        })
      })

      expect(hasTranslation('app.title', 'en')).toBe(true)
      expect(hasTranslation('app.title', 'de')).toBe(false) // Assuming not loaded
    })
  })

  describe('Error Handling', () => {
    test('should handle fetch errors gracefully', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation()
      
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'))
      
      // Should use fallback translations
      expect(t('app.title')).toBe('ArduBlocks')
      
      consoleSpy.mockRestore()
    })

    test('should handle invalid JSON gracefully', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation()
      
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => { throw new Error('Invalid JSON') }
      })
      
      // Should use fallback translations
      expect(t('app.title')).toBe('ArduBlocks')
      
      consoleSpy.mockRestore()
    })

    test('should handle 404 responses gracefully', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404
      })
      
      // Should use fallback translations
      expect(t('app.title')).toBe('ArduBlocks')
    })
  })

  describe('Browser vs Node Environment', () => {
    test('should detect browser environment', () => {
      expect(typeof window).toBe('object')
      expect(typeof document).toBe('object')
    })

    test('should handle missing navigator gracefully', () => {
      const originalNavigator = global.navigator
      delete (global as any).navigator
      
      setLanguage('en')
      expect(getCurrentLanguage()).toBe('en')
      
      global.navigator = originalNavigator
    })
  })

  describe('Memory Management', () => {
    test('should not leak memory with many translations', () => {
      const initialMemory = process.memoryUsage?.()?.heapUsed || 0
      
      // Simulate loading many translations
      for (let i = 0; i < 1000; i++) {
        t(`test.key.${i}`)
      }
      
      const finalMemory = process.memoryUsage?.()?.heapUsed || 0
      const memoryIncrease = finalMemory - initialMemory
      
      // Memory increase should be reasonable (less than 10MB)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024)
    })
  })

  describe('Edge Cases', () => {
    test('should handle empty translation keys', () => {
      expect(t('')).toBe('')
      expect(t('.')).toBe('.')
      expect(t('..')).toBe('..')
    })

    test('should handle undefined/null parameters', () => {
      expect(t('app.title', undefined)).toBe('ArduBlocks')
      expect(t('app.title', null as any)).toBe('ArduBlocks')
    })

    test('should handle circular references in parameters', () => {
      const circular: any = { name: 'test' }
      circular.self = circular
      
      expect(() => t('messages.welcome', circular)).not.toThrow()
    })

    test('should handle very long translation keys', () => {
      const longKey = 'a'.repeat(1000)
      expect(t(longKey)).toBe(longKey)
    })

    test('should handle special characters in keys', () => {
      const specialKey = 'test.key-with_special$chars@domain.com'
      expect(t(specialKey)).toBe(specialKey)
    })
  })
})
