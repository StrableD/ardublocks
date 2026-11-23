import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import SettingsSheet from './SettingsSheet.svelte';

describe('SettingsSheet.svelte Component', () => {
    afterEach(async () => {
        cleanup();
        await new Promise(r => setTimeout(r, 100));
    });

    it('renders settings panel when open is true', () => {
        render(SettingsSheet, {
            props: {
                open: true
            }
        });

        expect(screen.getByText('Settings')).toBeTruthy();
        expect(screen.getByText('Language')).toBeTruthy();
        expect(screen.getByText('Dark Theme')).toBeTruthy();
    });
});
