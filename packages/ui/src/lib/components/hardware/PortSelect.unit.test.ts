import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import PortSelect from './PortSelect.svelte';

describe('PortSelect.svelte Component', () => {
    it('renders placeholder when no initial port is provided', () => {
        const ports = new Map<string, string | undefined>([
            ['/dev/ttyACM0', 'Arduino Uno'],
            ['/dev/ttyUSB0', undefined]
        ]);

        render(PortSelect, {
            props: {
                ports
            }
        });

        expect(screen.getByText(/Select port/i)).toBeTruthy();
    });

    it('renders selected port board name in trigger when initialPort is provided', () => {
        const ports = new Map<string, string | undefined>([
            ['/dev/ttyACM0', 'Arduino Uno'],
            ['/dev/ttyUSB0', undefined]
        ]);

        render(PortSelect, {
            props: {
                ports,
                initialPort: '/dev/ttyACM0'
            }
        });

        expect(screen.getByText('Arduino Uno')).toBeTruthy();
    });

    it('falls back to port path when board name is undefined', () => {
        const ports = new Map<string, string | undefined>([['/dev/ttyUSB0', undefined]]);

        render(PortSelect, {
            props: {
                ports,
                initialPort: '/dev/ttyUSB0'
            }
        });

        expect(screen.getByText('/dev/ttyUSB0')).toBeTruthy();
    });

    it('handles empty ports map gracefully', () => {
        const ports = new Map<string, string | undefined>();

        render(PortSelect, {
            props: {
                ports
            }
        });

        expect(screen.getByText(/Select port/i)).toBeTruthy();
    });

    it('renders dropdown options with correct display text when clicked', async () => {
        const ports = new Map<string, string | undefined>([
            ['/dev/ttyACM0', 'Arduino Uno'],
            ['/dev/ttyUSB0', undefined]
        ]);

        const { getByRole } = render(PortSelect, {
            props: {
                ports
            }
        });

        const trigger = getByRole('combobox');
        expect(trigger.textContent).toMatch(/Select port/i);
        await fireEvent.keyDown(trigger, { key: 'Enter', code: 'Enter' });

        await waitFor(() => {
            const options = screen.getAllByRole('option');
            expect(options).toHaveLength(2);

            // First option has board name
            expect(options[0].textContent).toContain('Arduino Uno');
            // Second option falls back to port path
            expect(options[1].textContent).toContain('/dev/ttyUSB0');
        });

        // Close dropdown to prevent lingering async body-scroll-lock cleanups
        await fireEvent.keyDown(trigger, { key: 'Escape', code: 'Escape' });
    });
});
