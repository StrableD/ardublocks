import { logger } from '@ardublocks/logging/frontend';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ExtensionsPage from './+page.svelte';

const mockExtensionsList = [
    {
        origin: 'builtin',
        manifest: {
            id: 'ext-builtin-core',
            name: 'Core Builtin Blocks',
            description: 'Essential Arduino blocks',
            authors: ['Ardublocks Core'],
            version: '1.0.0'
        }
    },
    {
        origin: 'first-party',
        manifest: {
            id: 'ext-oled-display',
            name: 'OLED Display',
            description: 'SSD1306 OLED display library',
            authors: ['Ardublocks Team'],
            version: '2.1.0',
            repository: 'https://github.com/ardublocks/ext-oled'
        }
    }
];

const activeIds = new Set(['ext-builtin-core']);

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

vi.mock('#lib/controller/BlockGui.ts', () => ({
    BlockGui: {
        init: vi.fn().mockResolvedValue(mockGui)
    }
}));

describe('Extensions Gallery Page (+page.svelte)', () => {
    beforeEach(() => {
        activeIds.clear();
        activeIds.add('ext-builtin-core');
        vi.clearAllMocks();
    });

    it('renders header, title, and back link to workspace', async () => {
        render(ExtensionsPage);

        expect(screen.getByText('Extensions')).toBeTruthy();
        const backLink = screen.getByRole('link', { name: /Back to workspace/i }) as HTMLAnchorElement;
        expect(backLink).toBeTruthy();
        expect(backLink.getAttribute('href')).toBe('/');
    });

    it('loads and displays extension cards from BlockGui', async () => {
        render(ExtensionsPage);

        await vi.waitFor(() => {
            expect(screen.getByText('Core Builtin Blocks')).toBeTruthy();
            expect(screen.getByText('OLED Display')).toBeTruthy();
        });
    });

    it('triggers activation when Activate button is clicked on inactive extension without reloading list', async () => {
        render(ExtensionsPage);

        await vi.waitFor(() => {
            expect(screen.getByText('OLED Display')).toBeTruthy();
        });

        expect(mockGui.extensions.list).toHaveBeenCalledTimes(1);

        const activateBtn = screen.getByRole('button', { name: /Activate/i });
        await fireEvent.click(activateBtn);

        expect(mockGui.extensions.activate).toHaveBeenCalledWith('ext-oled-display');
        // Does not re-fetch the entire list from scratch (prevents scroll jump / page flash)
        expect(mockGui.extensions.list).toHaveBeenCalledTimes(1);
        // Updates the card state in-place to active
        await vi.waitFor(() => {
            expect(screen.getByRole('button', { name: /Deactivate/i })).toBeTruthy();
        });
    });

    it('handles activation failure gracefully without crashing and leaves card inactive', async () => {
        mockGui.extensions.activate.mockRejectedValueOnce(new Error('Network failure'));
        const loggerErrorSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});

        render(ExtensionsPage);

        await vi.waitFor(() => {
            expect(screen.getByText('OLED Display')).toBeTruthy();
        });

        const activateBtn = screen.getByRole('button', { name: /Activate/i });
        await fireEvent.click(activateBtn);

        expect(mockGui.extensions.activate).toHaveBeenCalledWith('ext-oled-display');
        expect(screen.getByRole('button', { name: /Activate/i })).toBeTruthy();
        expect(loggerErrorSpy).toHaveBeenCalled();
        loggerErrorSpy.mockRestore();
    });

    it('sorts non-builtin extensions before builtin extensions so builtins are at the bottom', async () => {
        render(ExtensionsPage);

        await vi.waitFor(() => {
            const titles = Array.from(document.querySelectorAll('[data-slot="card-title"]')).map(el => el.textContent?.trim());
            expect(titles.length).toBeGreaterThanOrEqual(2);
            // OLED Display (first-party) must come before Core Builtin Blocks (builtin)
            expect(titles[0]).toBe('OLED Display');
            expect(titles[1]).toBe('Core Builtin Blocks');
        });
    });
});
