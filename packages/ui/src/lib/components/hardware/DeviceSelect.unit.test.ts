import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { Device } from '../../../../../devices/src/types';
import DeviceSelect from './DeviceSelect.svelte';

describe('DeviceSelect.svelte Component', () => {
    const uno = Device.fromJson({
        fqbn: 'arduino:avr:uno',
        name: 'Arduino Uno',
        description: 'Uno board',
        manufacturer: 'Arduino',
        pins: [],
        capabilities: [],
        vendors: []
    });

    const mega = Device.fromJson({
        fqbn: 'arduino:avr:mega',
        name: 'Arduino Mega 2560',
        description: 'Mega board',
        manufacturer: 'Arduino',
        pins: [],
        capabilities: [],
        vendors: []
    });

    const invalidDevice = Device.fromJson({
        fqbn: '',
        name: 'Invalid Device',
        description: 'No FQBN',
        manufacturer: 'None',
        pins: [],
        capabilities: [],
        vendors: []
    });

    it('renders trigger with default placeholder when no device is selected', () => {
        render(DeviceSelect, {
            props: {
                devices: [uno, mega],
                selectedDevice: -1
            }
        });

        expect(screen.getByText(/Select device/i)).toBeTruthy();
    });

    it('renders selected device name in trigger when selectedDevice is specified', () => {
        render(DeviceSelect, {
            props: {
                devices: [uno, mega],
                selectedDevice: 0
            }
        });

        expect(screen.getByText('Arduino Uno')).toBeTruthy();
    });

    it('filters out devices with empty FQBN', () => {
        render(DeviceSelect, {
            props: {
                devices: [uno, invalidDevice],
                selectedDevice: 0
            }
        });

        expect(screen.getByText('Arduino Uno')).toBeTruthy();
    });

    it('handles empty devices list gracefully', () => {
        render(DeviceSelect, {
            props: {
                devices: [],
                selectedDevice: -1
            }
        });

        expect(screen.getByText(/Select device/i)).toBeTruthy();
    });

    it('renders dropdown options in the correct order when clicked', async () => {
        const { getByRole } = render(DeviceSelect, {
            props: {
                devices: [uno, mega],
                selectedDevice: -1
            }
        });

        const trigger = getByRole('combobox');
        expect(trigger.textContent).toMatch(/Select device/i);
        await fireEvent.keyDown(trigger, { key: 'Enter', code: 'Enter' });

        // Bits-ui renders content in a portal or inline, usually as 'option'
        await waitFor(() => {
            const options = screen.getAllByRole('option');
            expect(options).toHaveLength(2);
            expect(options[0].textContent).toContain('Arduino Uno');
            expect(options[1].textContent).toContain('Arduino Mega 2560');
        });

        // Close dropdown to prevent lingering async body-scroll-lock cleanups
        await fireEvent.keyDown(trigger, { key: 'Escape', code: 'Escape' });
    });
});
