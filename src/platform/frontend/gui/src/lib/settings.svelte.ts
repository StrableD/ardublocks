/**
 * The key used to store application settings in local storage.
 */
const STORAGE_KEY = "app_settings";

/**
 * Default application settings fallback.
 */
const defaultSettings = {
  theme: "system",
  language: "en",
  hideUnsupportedBrowserWarning: false,
};

/**
 * A reactive store for managing and persisting application settings.
 */
class SettingsStore {
  /**
   * The current settings state.
   */
  value = $state(defaultSettings);

  /**
   * Initializes the settings store, attempting to load existing settings from local storage.
   */
  constructor() {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          this.value = JSON.parse(stored);
        } catch (e) {
          console.error("Error parsing storage", e);
        }
      }
    }
  }

  /**
   * Sets up an effect to automatically synchronize settings changes to local storage.
   * This should be called within a Svelte component component initialization.
   */
  initSync() {
    $effect(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.value));
    });
  }
}

/**
 * Singleton instance of the SettingsStore for use across the application.
 */
export const settings = new SettingsStore();