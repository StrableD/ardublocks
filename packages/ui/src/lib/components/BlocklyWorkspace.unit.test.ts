import { render, screen } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import BlocklyWorkspace from './BlocklyWorkspace.svelte';

describe('BlocklyWorkspace.svelte Component', () => {
    it('renders workspace shell and extensions modal trigger button', () => {
        const { container } = render(BlocklyWorkspace);

        expect(container.querySelector('.workspace-shell')).toBeTruthy();
        expect(container.querySelector('.workspace-host')).toBeTruthy();

        const extBtn = screen.getByRole('button', { name: /Extensions/i });
        expect(extBtn).toBeTruthy();
    });
});
