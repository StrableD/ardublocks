export type SupportedLanguage = 'en' | 'de'
export type TranslationKey = string

interface TranslationData {
  [key: string]: string | TranslationData
}

class I18nManager {
  private currentLanguage: SupportedLanguage = 'en'
  private translations: Map<SupportedLanguage, TranslationData> = new Map()
  private fallbackLanguage: SupportedLanguage = 'en'

  constructor() {
    this.loadTranslations()
  }

  /**
   * Load translations from JSON files or pre-loaded data
   */
  private async loadTranslations(): Promise<void> {
    try {
      // In a real environment, you would load from your JSON files
      // For now, we'll use inline translations or import them
      const enTranslations = await this.loadTranslationFile('en')
      const deTranslations = await this.loadTranslationFile('de')
      
      if (enTranslations) this.translations.set('en', enTranslations)
      if (deTranslations) this.translations.set('de', deTranslations)
    } catch (error) {
      console.error('Error loading translations:', error)
      // Use fallback translations
      this.loadFallbackTranslations()
    }
  }

  /**
   * Load a specific translation file
   */
  private async loadTranslationFile(language: SupportedLanguage): Promise<TranslationData | null> {
    try {
      // For browser environment, we need to fetch the files
      if (typeof window !== 'undefined') {
        const response = await fetch(`/locales/${language}.json`)
        if (response.ok) {
          return await response.json()
        }
      }
      // For Node.js environment (Electron main process)
      else if (typeof require !== 'undefined') {
        const fs = require('fs')
        const path = require('path')
        const filePath = path.join(__dirname, 'locales', `${language}.json`)
        
        if (fs.existsSync(filePath)) {
          const content = fs.readFileSync(filePath, 'utf-8')
          return JSON.parse(content)
        }
      }
    } catch (error) {
      console.error(`Error loading ${language} translations:`, error)
    }
    return null
  }

  /**
   * Load basic fallback translations if files can't be loaded
   */
  private loadFallbackTranslations(): void {
    const enFallback = {
      app: { title: 'ArduBlocks' },
      error: { title: 'Error' },
      status: { ready: 'Ready' }
    }
    
    const deFallback = {
      app: { title: 'ArduBlocks' },
      error: { title: 'Fehler' },
      status: { ready: 'Bereit' }
    }
    
    this.translations.set('en', enFallback)
    this.translations.set('de', deFallback)
  }

  /**
   * Set the current language
   */
  setLanguage(language: SupportedLanguage): void {
    if (this.translations.has(language)) {
      this.currentLanguage = language
    } else {
      console.warn(`Language ${language} not available, using fallback`)
      this.currentLanguage = this.fallbackLanguage
    }
  }

  /**
   * Get the current language
   */
  getCurrentLanguage(): SupportedLanguage {
    return this.currentLanguage
  }

  /**
   * Get available languages
   */
  getAvailableLanguages(): SupportedLanguage[] {
    return Array.from(this.translations.keys())
  }

  /**
   * Translate a key with optional parameters
   */
  translate(key: TranslationKey, params?: Record<string, string | number>): string {
    const translation = this.getNestedTranslation(key, this.currentLanguage) || 
                       this.getNestedTranslation(key, this.fallbackLanguage) || 
                       key

    if (params) {
      return this.interpolateParams(translation, params)
    }

    return translation
  }

  /**
   * Get nested translation by dot notation key
   */
  private getNestedTranslation(key: string, language: SupportedLanguage): string | null {
    const translations = this.translations.get(language)
    if (!translations) return null

    const keys = key.split('.')
    let current: any = translations

    for (const k of keys) {
      if (current && typeof current === 'object' && k in current) {
        current = current[k]
      } else {
        return null
      }
    }

    return typeof current === 'string' ? current : null
  }

  /**
   * Interpolate parameters in translation string
   */
  private interpolateParams(text: string, params: Record<string, string | number>): string {
    let result = text

    for (const [key, value] of Object.entries(params)) {
      const placeholder = `{{${key}}}`
      result = result.replace(new RegExp(placeholder, 'g'), String(value))
    }

    return result
  }

  /**
   * Check if a translation exists
   */
  hasTranslation(key: TranslationKey, language?: SupportedLanguage): boolean {
    const lang = language || this.currentLanguage
    return this.getNestedTranslation(key, lang) !== null
  }
}

// Create singleton instance
const i18nManager = new I18nManager()

// Export convenience functions
export function setLanguage(language: SupportedLanguage): void {
  i18nManager.setLanguage(language)
}

export function getCurrentLanguage(): SupportedLanguage {
  return i18nManager.getCurrentLanguage()
}

export function getAvailableLanguages(): SupportedLanguage[] {
  return i18nManager.getAvailableLanguages()
}

export function t(key: TranslationKey, params?: Record<string, string | number>): string {
  return i18nManager.translate(key, params)
}

export function hasTranslation(key: TranslationKey, language?: SupportedLanguage): boolean {
  return i18nManager.hasTranslation(key, language)
}

// Export the manager instance for advanced usage
export { i18nManager }
