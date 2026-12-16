import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BlockGui } from '#lib/controller/BlockGui.ts';
import * as m from '#lib/paraglide/messages.js';
import * as runtime from '#lib/paraglide/runtime.js';
import { settings } from '../../settings.svelte';
import LanguageSelect from './LanguageSelect.svelte';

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

    it('updates settings and calls setLocale with reload: false on language change', async () => {
        const setLocaleSpy = vi.spyOn(runtime, 'setLocale').mockImplementation(() => {});
        const mockGui = { setLocale: vi.fn() };
        (BlockGui as unknown as { instance?: unknown }).instance = mockGui;

        const { getByRole } = render(LanguageSelect, { props: { id: 'lang-select' } });

        const trigger = getByRole('combobox');
        expect(trigger.textContent).toMatch(/English/i);
        await fireEvent.keyDown(trigger, { key: 'Enter', code: 'Enter' });

        await waitFor(() => {
            const options = screen.getAllByRole('option');
            expect(options.length).toBeGreaterThanOrEqual(2);
        });

        const germanOption = screen.getByRole('option', { name: 'Deutsch' });
        await fireEvent.pointerDown(germanOption);
        await fireEvent.pointerUp(germanOption);
        await fireEvent.click(germanOption);

        await waitFor(() => {
            expect(settings.value.language).toBe('de');
            expect(setLocaleSpy).toHaveBeenCalledWith('de', { reload: false });
            expect(mockGui.setLocale).toHaveBeenCalledWith('de');
        });
    });
});
