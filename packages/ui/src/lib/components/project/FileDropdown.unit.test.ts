import { render, screen, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import FileDropdown from './FileDropdown.svelte';

describe('FileDropdown.svelte Component', () => {
    it('renders File dropdown menu trigger', () => {
        const onNewProject = vi.fn();
        const onSaveProject = vi.fn();
        const onLoadProject = vi.fn();

        render(FileDropdown, {
            props: {
                unsavedChanges: false,
                onNewProject,
                onSaveProject,
                onLoadProject
            }
        });

        expect(screen.getByRole('button', { name: /File/i })).toBeTruthy();
    });
});
