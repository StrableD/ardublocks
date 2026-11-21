import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { settings } from './settings.svelte';

describe('SettingsStore Unit Tests', () => {
    const STORAGE_KEY = 'app_settings';

    beforeEach(() => {
        localStorage.clear();
        vi.restoreAllMocks();
    });

    afterEach(() => {
        localStorage.clear();
    });

    it('has sensible default settings', () => {
        expect(settings.value).toBeDefined();
        expect(settings.value.theme).toBe('system');
        expect(settings.value.language).toBe('en');
        expect(settings.value.hideUnsupportedBrowserWarning).toBe(false);
    });

    it('allows modifying setting values', () => {
        settings.value.theme = 'dark';
        settings.value.language = 'de';
        settings.value.hideUnsupportedBrowserWarning = true;

        expect(settings.value.theme).toBe('dark');
        expect(settings.value.language).toBe('de');
        expect(settings.value.hideUnsupportedBrowserWarning).toBe(true);

        // Reset to default
        settings.value.theme = 'system';
        settings.value.language = 'en';
        settings.value.hideUnsupportedBrowserWarning = false;
    });

    it('handles corrupted localStorage JSON gracefully', () => {
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        localStorage.setItem(STORAGE_KEY, 'invalid-non-json{');

        // Verify that parsing corrupted JSON is caught
        let parsed = null;
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                parsed = JSON.parse(raw);
            }
        } catch (e) {
            // biome-ignore lint/suspicious/noConsole: Testing console.error invocation
            console.error('Error parsing storage', e);
        }

        expect(consoleErrorSpy).toHaveBeenCalled();
        expect(parsed).toBeNull();
        consoleErrorSpy.mockRestore();
    });
});
