import { logger } from '@ardublocks/logging/frontend';
import { overwriteGetLocale } from './paraglide/runtime.js';

/**
 * The key used to store application settings in local storage.
 */
const STORAGE_KEY = 'app_settings';

/**
 * Default application settings fallback.
 */
const defaultSettings = {
    theme: 'system',
    language: 'en',
    hideUnsupportedBrowserWarning: false
};

/**
 * A reactive store for managing application settings, persisted to localStorage.
 */
class SettingsStore {
    /**
     * The current settings state.
     */
    value = $state(defaultSettings);

    /**
     * Initializes the store by attempting to load persisted settings from localStorage.
     */
    constructor() {
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                try {
                    this.value = JSON.parse(stored);
                } catch (e) {
                    logger.error('Error parsing storage', { error: e });
                }
            }
        }
        try {
            overwriteGetLocale(() => (this.value.language === 'de' ? 'de' : 'en'));
        } catch {
            // Ignored if paraglide runtime is uninitialized or unavailable
        }
    }

    /**
     * Sets up a reactive effect to automatically sync store changes back to localStorage.
     * This should be called during component initialization where $effect is allowed.
     */
    initSync() {
        $effect(() => {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.value));
        });
    }
}

/**
 * Singleton instance of the SettingsStore for global use.
 */
export const settings = new SettingsStore();
