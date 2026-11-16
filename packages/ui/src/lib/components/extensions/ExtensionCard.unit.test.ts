import { render, screen, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import ExtensionCard from './ExtensionCard.svelte';
import type { Extension } from './extension';

describe('ExtensionCard.svelte Component', () => {
    const baseExt: Extension = {
        id: 'ext-servo',
        name: 'Servo Extension',
        description: 'Control standard servo motors with ease.',
        author: 'Ardublocks Team',
        version: '1.0.0',
        repository: 'https://github.com/ardublocks/ext-servo',
        type: 'first-party'
    };

    it('renders basic extension details and repository link', () => {
        const onActivate = vi.fn();
        const onDeactivate = vi.fn();

        render(ExtensionCard, {
            props: {
                extension: baseExt,
                isActive: false,
                isBuiltin: false,
                onActivate,
                onDeactivate
            }
        });

        expect(screen.getByText('Servo Extension')).toBeTruthy();
        expect(screen.getByText('Control standard servo motors with ease.')).toBeTruthy();
        const repoLink = screen.getByRole('link', { name: /Repository/i }) as HTMLAnchorElement;
        expect(repoLink).toBeTruthy();
        expect(repoLink.href).toBe('https://github.com/ardublocks/ext-servo');
    });

    it('renders inactive state with Activate button and calls onActivate on click', async () => {
        const onActivate = vi.fn();
        const onDeactivate = vi.fn();

        render(ExtensionCard, {
            props: {
                extension: baseExt,
                isActive: false,
                isBuiltin: false,
                onActivate,
                onDeactivate
            }
        });

        expect(screen.getByText(/Inactive/i)).toBeTruthy();
        const activateBtn = screen.getByRole('button', { name: /Activate/i });
        await fireEvent.click(activateBtn);

        expect(onActivate).toHaveBeenCalledTimes(1);
        expect(onActivate).toHaveBeenCalledWith('ext-servo');
        expect(onDeactivate).not.toHaveBeenCalled();
    });

    it('renders active state with Deactivate button and calls onDeactivate on click', async () => {
        const onActivate = vi.fn();
        const onDeactivate = vi.fn();

        render(ExtensionCard, {
            props: {
                extension: baseExt,
                isActive: true,
                isBuiltin: false,
                onActivate,
                onDeactivate
            }
        });

        expect(screen.getByText(/Active/i)).toBeTruthy();
        const deactivateBtn = screen.getByRole('button', { name: /Deactivate/i });
        await fireEvent.click(deactivateBtn);

        expect(onDeactivate).toHaveBeenCalledTimes(1);
        expect(onDeactivate).toHaveBeenCalledWith('ext-servo');
        expect(onActivate).not.toHaveBeenCalled();
    });

    it('renders builtin extension with disabled action button', () => {
        const onActivate = vi.fn();
        const onDeactivate = vi.fn();

        render(ExtensionCard, {
            props: {
                extension: { ...baseExt, type: 'builtin' },
                isActive: true,
                isBuiltin: true,
                onActivate,
                onDeactivate
            }
        });

        expect(screen.getByText('Built-in')).toBeTruthy();
        const builtinBtn = screen.getByRole('button', { name: /Built-in \(Active\)/i }) as HTMLButtonElement;
        expect(builtinBtn).toBeTruthy();
        expect(builtinBtn.disabled).toBe(true);
    });

    it('handles extension without repository link gracefully', () => {
        const onActivate = vi.fn();
        const onDeactivate = vi.fn();

        render(ExtensionCard, {
            props: {
                extension: { ...baseExt, repository: undefined },
                isActive: false,
                isBuiltin: false,
                onActivate,
                onDeactivate
            }
        });

        expect(screen.queryByRole('link', { name: /Repository/i })).toBeNull();
    });

    it('maintains the same button element reference when transitioning between active and inactive', async () => {
        const onActivate = vi.fn();
        const onDeactivate = vi.fn();

        const { rerender } = render(ExtensionCard, {
            props: {
                extension: baseExt,
                isActive: false,
                isBuiltin: false,
                onActivate,
                onDeactivate
            }
        });

        const initialBtn = screen.getByRole('button', { name: /Activate/i });
        expect(initialBtn).toBeTruthy();

        await rerender({
            extension: baseExt,
            isActive: true,
            isBuiltin: false,
            onActivate,
            onDeactivate
        });

        const updatedBtn = screen.getByRole('button', { name: /Deactivate/i });
        expect(updatedBtn).toBe(initialBtn);
    });
});
