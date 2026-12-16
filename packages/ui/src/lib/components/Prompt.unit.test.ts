import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setupTestEnvironment } from '../../test/setup';
import Prompt from './Prompt.svelte';

describe('Prompt.svelte Component', () => {
    beforeEach(() => {
        setupTestEnvironment();
    });

    it('should be closed initially and render nothing visible in dialog', () => {
        render(Prompt);
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('should open and display title and default value when showPrompt is invoked', async () => {
        const component = render(Prompt);
        const onResult = vi.fn();

        component.component.showPrompt('Enter project name', 'MyProject', onResult);
        await fireEvent.animationEnd(document.body);

        expect(screen.getByText('Enter project name')).toBeTruthy();
        const input = screen.getByRole('textbox') as HTMLInputElement;
        expect(input).toBeTruthy();
        expect(input.value).toBe('MyProject');
    });

    it('should submit updated value when OK button is clicked', async () => {
        const component = render(Prompt);
        const onResult = vi.fn();

        component.component.showPrompt('Enter variable name', 'var1', onResult);
        await fireEvent.animationEnd(document.body);

        const input = screen.getByRole('textbox') as HTMLInputElement;
        await fireEvent.input(input, { target: { value: 'newVar' } });

        const okBtn = screen.getByRole('button', { name: /ok/i });
        await fireEvent.click(okBtn);

        expect(onResult).toHaveBeenCalledTimes(1);
        expect(onResult).toHaveBeenCalledWith('newVar');
    });

    it('should submit value on Enter key press in input field', async () => {
        const component = render(Prompt);
        const onResult = vi.fn();

        component.component.showPrompt('Enter board name', 'Uno', onResult);
        await fireEvent.animationEnd(document.body);

        const input = screen.getByRole('textbox') as HTMLInputElement;
        await fireEvent.keyDown(input, { key: 'Enter' });

        expect(onResult).toHaveBeenCalledWith('Uno');
    });

    it('should return null when Cancel button is clicked', async () => {
        const component = render(Prompt);
        const onResult = vi.fn();

        component.component.showPrompt('Enter something', 'default', onResult);
        await fireEvent.animationEnd(document.body);

        const cancelBtn = screen.getByRole('button', { name: /cancel/i });
        await fireEvent.click(cancelBtn);

        expect(onResult).toHaveBeenCalledTimes(1);
        expect(onResult).toHaveBeenCalledWith(null);
    });

    it('should handle consecutive prompt invocations safely', async () => {
        const component = render(Prompt);
        const onResult1 = vi.fn();
        const onResult2 = vi.fn();

        // First prompt - cancelled
        component.component.showPrompt('Prompt 1', 'val1', onResult1);
        await fireEvent.animationEnd(document.body);
        const cancelBtn = screen.getByRole('button', { name: /cancel/i });
        await fireEvent.click(cancelBtn);
        expect(onResult1).toHaveBeenCalledWith(null);

        // Second prompt - submitted
        component.component.showPrompt('Prompt 2', 'val2', onResult2);
        await fireEvent.animationEnd(document.body);
        expect(screen.getByText('Prompt 2')).toBeTruthy();
        const okBtn = screen.getByRole('button', { name: /ok/i });
        await fireEvent.click(okBtn);
        expect(onResult2).toHaveBeenCalledWith('val2');
    });
});
