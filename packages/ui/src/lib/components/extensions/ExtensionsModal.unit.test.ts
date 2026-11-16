import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ExtensionsModal from './ExtensionsModal.svelte';

const mockExtensionsList = [
    {
        origin: 'builtin',
        manifest: {
            id: 'ext-builtin-math',
            name: 'Math Blocks',
            description: 'Core arithmetic and logic',
            authors: ['Ardublocks Core'],
            version: '1.0.0'
        }
    },
    {
        origin: 'first-party',
        manifest: {
            id: 'ext-servo-motor',
            name: 'Servo Motor',
            description: 'Control RC Servos',
            authors: ['Ardublocks Team'],
            version: '1.0.0'
        }
    }
];

const activeIds = new Set(['ext-builtin-math']);

const mockGui = {
    extensions: {
        list: vi.fn().mockResolvedValue(mockExtensionsList),
        isActive: vi.fn().mockImplementation((id: string) => activeIds.has(id)),
        activate: vi.fn().mockImplementation(async (id: string) => {
            activeIds.add(id);
        }),
        deactivate: vi.fn().mockImplementation(async (id: string) => {
            activeIds.delete(id);
        })
    }
};

vi.mock('$lib/controller/BlockGui', () => ({
    BlockGui: {
        init: vi.fn().mockResolvedValue(mockGui)
    }
}));

describe('ExtensionsModal.svelte Component', () => {
    beforeEach(() => {
        activeIds.clear();
        activeIds.add('ext-builtin-math');
        vi.clearAllMocks();
    });

    it('renders dialog and sorts non-builtin extensions before builtin extensions', async () => {
        const { unmount } = render(ExtensionsModal, { props: { open: true } });

        await waitFor(() => {
            const titles = Array.from(document.querySelectorAll('[data-slot="card-title"]')).map((el) =>
                el.textContent?.trim()
            );
            expect(titles.length).toBeGreaterThanOrEqual(2);
            // Servo Motor (first-party) must be displayed before Math Blocks (builtin)
            expect(titles[0]).toBe('Servo Motor');
            expect(titles[1]).toBe('Math Blocks');
        });

        unmount();
    });

    it('toggles extension activation in-place without unmounting dialog or re-fetching list', async () => {
        const { unmount } = render(ExtensionsModal, { props: { open: true } });

        await waitFor(() => {
            expect(screen.getByText('Servo Motor')).toBeTruthy();
        });

        expect(mockGui.extensions.list).toHaveBeenCalledTimes(1);

        const activateBtn = screen.getByRole('button', { name: /Activate/i });
        await fireEvent.click(activateBtn);

        expect(mockGui.extensions.activate).toHaveBeenCalledWith('ext-servo-motor');
        expect(mockGui.extensions.list).toHaveBeenCalledTimes(1);

        await waitFor(() => {
            expect(screen.getByRole('button', { name: /Deactivate/i })).toBeTruthy();
        });

        unmount();
    });
});
