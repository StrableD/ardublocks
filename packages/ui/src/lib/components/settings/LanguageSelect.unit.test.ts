import { render, screen } from '@testing-library/svelte';
import { describe, it, expect, beforeEach } from 'vitest';
import LanguageSelect from './LanguageSelect.svelte';
import { settings } from '../../settings.svelte';

describe('LanguageSelect.svelte Component', () => {
    beforeEach(() => {
        settings.value.language = 'en';
    });

    it('renders language selector with current language trigger', () => {
        render(LanguageSelect, { props: { id: 'lang-select' } });

        expect(screen.getByText(/English|Deutsch/i)).toBeTruthy();
    });
});
