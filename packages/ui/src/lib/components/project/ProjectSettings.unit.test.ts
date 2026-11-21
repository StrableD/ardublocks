import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it } from 'vitest';
import { projectTitle, selectedDevice, selectedPort } from '../../stores/projectStore';
import ProjectSettings from './ProjectSettings.svelte';

describe('ProjectSettings.svelte Component', () => {
    beforeEach(() => {
        projectTitle.set('My Arduino Project');
        selectedDevice.set(undefined);
        selectedPort.set(undefined);
    });

    it('renders project name input and settings button trigger', () => {
        render(ProjectSettings);

        const input = screen.getByPlaceholderText(/Project name/i) as HTMLInputElement;
        expect(input).toBeTruthy();
        expect(input.value).toBe('My Arduino Project');

        const buttons = screen.getAllByRole('button');
        expect(buttons.length).toBeGreaterThan(0);
    });

    it('opens project settings dialog when settings button is clicked', async () => {
        render(ProjectSettings);

        const settingsBtn = screen.getByRole('button');
        await fireEvent.click(settingsBtn);

        expect(screen.getByText('Project Settings')).toBeTruthy();
        expect(screen.getByRole('button', { name: /Save/i })).toBeTruthy();
    });
});
