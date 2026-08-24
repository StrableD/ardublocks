import { render, screen } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import SettingsSheet from './SettingsSheet.svelte';

describe('SettingsSheet.svelte Component', () => {
    it('renders settings panel when open is true', async () => {
        render(SettingsSheet, {
            props: {
                open: true
            }
        });

        expect(screen.getByText('Settings')).toBeTruthy();
        expect(screen.getByText('Language')).toBeTruthy();
        expect(screen.getByText('Dark Theme')).toBeTruthy();

        // Allow bits-ui internal timeouts (e.g. body-scroll-lock) to resolve before jsdom teardown
        await new Promise(r => setTimeout(r, 10));
    });
});
