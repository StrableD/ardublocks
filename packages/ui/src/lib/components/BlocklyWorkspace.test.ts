import { render, screen } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import BlocklyWorkspace from './BlocklyWorkspace.svelte';

describe('BlocklyWorkspace.svelte Component', () => {
    it('renders workspace shell and extensions navigation link', () => {
        const { container } = render(BlocklyWorkspace);

        expect(container.querySelector('.workspace-shell')).toBeTruthy();
        expect(container.querySelector('.workspace-host')).toBeTruthy();

        const extLink = screen.getByRole('link', { name: /Extensions/i }) as HTMLAnchorElement;
        expect(extLink).toBeTruthy();
        expect(extLink.href).toContain('/extensions');
    });
});
