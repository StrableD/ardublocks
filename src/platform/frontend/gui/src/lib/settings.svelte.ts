const STORAGE_KEY = "app_settings";

const defaultSettings = {
  theme: "system",
  language: "en",
  hideUnsupportedBrowserWarning: false,
};

class SettingsStore {
  value = $state(defaultSettings);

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

  initSync() {
    $effect(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.value));
    });
  }
}

export const settings = new SettingsStore();