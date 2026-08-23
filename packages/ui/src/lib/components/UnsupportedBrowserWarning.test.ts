import { render, screen, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import UnsupportedBrowserWarning from './UnsupportedBrowserWarning.svelte';

describe('UnsupportedBrowserWarning.svelte Component', () => {
    it('renders warning dialog and handles Understood action', async () => {
        const onUnderstood = vi.fn();

        render(UnsupportedBrowserWarning, {
            props: {
                onUnderstood
            }
        });


        expect(screen.getByText('Warning: Unsupported Browser Detected')).toBeTruthy();
        expect(screen.getByText(/This browser is not supported/i)).toBeTruthy();

        const understoodBtn = screen.getByRole('button', { name: /Understood/i });
        await fireEvent.click(understoodBtn);

        expect(onUnderstood).toHaveBeenCalledTimes(1);
    });
});
