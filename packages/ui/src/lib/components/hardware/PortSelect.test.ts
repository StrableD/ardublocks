import { render, screen } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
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
        const ports = new Map<string, string | undefined>([
            ['/dev/ttyUSB0', undefined]
        ]);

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

		const { getByRole, getAllByRole } = render(PortSelect, {
			props: {
				ports
			}
		});

		const trigger = getByRole('combobox');
		await trigger.click();

		const options = getAllByRole('option');
		expect(options).toHaveLength(2);
		
		// First option has board name
		expect(options[0].textContent).toContain('Arduino Uno');
		// Second option falls back to port path
		expect(options[1].textContent).toContain('/dev/ttyUSB0');
	});
});
