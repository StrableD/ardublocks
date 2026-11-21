import { render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import CreateNewProject from './CreateNewProject.svelte';

describe('CreateNewProject.svelte Component', () => {
    it('renders project creation dialog with title, description, and inputs', () => {
        const onNewProject = vi.fn();
        const onSaveProject = vi.fn();
        const onLoadProject = vi.fn();

        const { unmount } = render(CreateNewProject, {
            props: {
                onNewProject,
                onSaveProject,
                onLoadProject
            }
        });

        expect(screen.getByText('Create New Project')).toBeTruthy();
        expect(screen.getByText('What should your new project be called?')).toBeTruthy();
        expect(screen.getByRole('textbox')).toBeTruthy();
        expect(screen.getByRole('button', { name: /Create/i })).toBeTruthy();
        expect(screen.getByRole('button', { name: /Cancel/i })).toBeTruthy();

        unmount();
    });
});
