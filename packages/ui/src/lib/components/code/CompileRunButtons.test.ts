import { render, screen, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import CompileRunButtons from './CompileRunButtons.svelte';

describe('CompileRunButtons.svelte Component', () => {
    it('renders compile and run buttons', () => {
        const onCompile = vi.fn();
        const onRun = vi.fn();

        render(CompileRunButtons, {
            props: {
                onCompile,
                onRun
            }
        });


        expect(screen.getByRole('button', { name: /Compile/i })).toBeTruthy();
        expect(screen.getByRole('button', { name: /Run/i })).toBeTruthy();
    });

    it('triggers onCompile when Compile button is clicked', async () => {
        const onCompile = vi.fn();
        const onRun = vi.fn();

        render(CompileRunButtons, {
            props: {
                onCompile,
                onRun
            }
        });

        const compileBtn = screen.getByRole('button', { name: /Compile/i });
        await fireEvent.click(compileBtn);

        expect(onCompile).toHaveBeenCalledTimes(1);
        expect(onRun).not.toHaveBeenCalled();
    });

    it('triggers onRun when Run button is clicked', async () => {
        const onCompile = vi.fn();
        const onRun = vi.fn();

        render(CompileRunButtons, {
            props: {
                onCompile,
                onRun
            }
        });

        const runBtn = screen.getByRole('button', { name: /Run/i });
        await fireEvent.click(runBtn);

        expect(onRun).toHaveBeenCalledTimes(1);
        expect(onCompile).not.toHaveBeenCalled();
    });
});
