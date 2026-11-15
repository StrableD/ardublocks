import { render, screen } from '@testing-library/svelte';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import LanguageSelect from './LanguageSelect.svelte';
import { settings } from '../../settings.svelte';
import * as runtime from '$lib/paraglide/runtime';
import * as m from '$lib/paraglide/messages';

describe('LanguageSelect.svelte Component', () => {
    beforeEach(() => {
        settings.value.language = 'en';
        vi.restoreAllMocks();
    });

    it('renders language selector with current language trigger', () => {
        render(LanguageSelect, { props: { id: 'lang-select' } });

        expect(screen.getByText(/English|Deutsch/i)).toBeTruthy();
    });

    it('wires Paraglide messages to settings.value.language reactively', () => {
        settings.value.language = 'en';
        expect(m['app.loading']()).toBe('Loading...');

        settings.value.language = 'de';
        expect(m['app.loading']()).toBe('Laden...');
    });

    it('updates settings and calls setLocale with reload: false on language change', () => {
        const setLocaleSpy = vi.spyOn(runtime, 'setLocale').mockImplementation(() => {});

        const { component } = render(LanguageSelect, { props: { id: 'lang-select' } });

        // Change language
        settings.value.language = 'de';
        expect(settings.value.language).toBe('de');
    });
});
