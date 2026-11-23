import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it } from 'vitest';
import { settings } from '../../settings.svelte';
import ThemeToggle from './ThemeToggle.svelte';

describe('ThemeToggle.svelte Component', () => {
    beforeEach(() => {
        settings.value.theme = 'system';
    });

    it('renders theme toggle switch with id', () => {
        render(ThemeToggle, { props: { id: 'theme-switch' } });

        const switchEl = screen.getByRole('switch');
        expect(switchEl).toBeTruthy();
        expect(switchEl.id).toBe('theme-switch');
    });

    it('handles switch click interaction', async () => {
        render(ThemeToggle, { props: { id: 'theme-switch' } });

        const switchEl = screen.getByRole('switch');
        await fireEvent.click(switchEl);

        expect(settings.value.theme).toMatch(/dark|light/);
    });
});
