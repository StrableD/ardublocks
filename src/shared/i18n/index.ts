// Re-export everything from the new I18nManager
export {
  setLanguage,
  getCurrentLanguage,
  getAvailableLanguages,
  t,
  hasTranslation,
  i18nManager,
  type SupportedLanguage,
  type TranslationKey
} from './I18nManager'

// Legacy compatibility - these will be deprecated
export const translations = {
  en: {},
  de: {}
}

// Browser detection utility
export function detectBrowserLanguage(): 'en' | 'de' {
  if (typeof navigator !== 'undefined') {
    const lang = navigator.language.toLowerCase()
    if (lang.startsWith('de')) return 'de'
  }
  return 'en'
}
