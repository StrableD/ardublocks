import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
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

    it('centers alert dialog via flex wrapper without subpixel translate, zoom, or fixed h-fit classes', () => {
        const { unmount } = render(UnsupportedBrowserWarning, {
            props: {
                onUnderstood: vi.fn()
            }
        });

        const dialog = document.querySelector('[data-slot="alert-dialog-content"]');
        expect(dialog).toBeTruthy();
        expect(dialog?.className).toContain('relative');
        expect(dialog?.className).toContain('pointer-events-auto');
        expect(dialog?.className).not.toContain('h-fit');
        expect(dialog?.className).not.toContain('-translate-x-1/2');
        expect(dialog?.className).not.toContain('-translate-y-1/2');
        expect(dialog?.className).not.toContain('zoom-in-95');
        expect(dialog?.className).not.toContain('zoom-out-95');

        const wrapper = dialog?.parentElement;
        expect(wrapper?.className).toContain('fixed');
        expect(wrapper?.className).toContain('inset-0');
        expect(wrapper?.className).toContain('flex');
        expect(wrapper?.className).toContain('items-center');
        expect(wrapper?.className).toContain('justify-center');
        expect(wrapper?.className).toContain('pointer-events-none');

        unmount();
    });
});
