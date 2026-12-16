import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { selectedDevice, selectedPort } from '#lib/stores/projectStore.ts';
import { Device } from '../../../devices/src/types';
import MainPage from './+page.svelte';

const mockGui = {
    workspace: {
        attach: vi.fn(),
        detach: vi.fn()
    },
    code: {
        onCodeChanged: vi.fn().mockReturnValue(() => {})
    },
    arduino: {
        compile: vi.fn().mockResolvedValue('/tmp/build/output.hex'),
        upload: vi.fn().mockResolvedValue(undefined),
        sendSerial: vi.fn(),
        isSerialSupported: vi.fn().mockResolvedValue(true)
    }
};

vi.mock('#lib/controller/BlockGui.ts', () => ({
    BlockGui: {
        init: vi.fn().mockResolvedValue(mockGui)
    }
}));

describe('Main Workspace Page (+page.svelte)', () => {
    let alertSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
        selectedDevice.set(undefined);
        selectedPort.set(undefined);
        vi.clearAllMocks();
    });

    afterEach(() => {
        alertSpy.mockRestore();
    });

    it('renders main workspace panes including buttons and editors', async () => {
        render(MainPage);
        await vi.waitFor(() => {
            expect(screen.getByRole('button', { name: /Compile/i })).toBeTruthy();
        });

        expect(screen.getByRole('button', { name: /Run/i })).toBeTruthy();
        expect(screen.getByText(/Serial Monitor/i)).toBeTruthy();
    });

    it('prompts user when Compile is clicked without a selected device', async () => {
        render(MainPage);
        await vi.waitFor(() => {
            expect(screen.getByRole('button', { name: /Compile/i })).toBeTruthy();
        });

        // Allow onMount async init to complete
        await new Promise(r => setTimeout(r, 20));

        const compileBtn = screen.getByRole('button', { name: /Compile/i });
        await fireEvent.click(compileBtn);

        expect(alertSpy).toHaveBeenCalledWith('Select a Device first.');
        expect(mockGui.arduino.compile).not.toHaveBeenCalled();
    });

    it('compiles code when device is selected and Compile is clicked', async () => {
        const uno = Device.fromJson({
            fqbn: 'arduino:avr:uno',
            name: 'Arduino Uno',
            description: 'Uno',
            manufacturer: 'Arduino',
            pins: [],
            capabilities: [],
            vendors: []
        });
        selectedDevice.set(uno);

        render(MainPage);
        await new Promise(r => setTimeout(r, 20));

        const compileBtn = screen.getByRole('button', { name: /Compile/i });
        await fireEvent.click(compileBtn);

        expect(mockGui.arduino.compile).toHaveBeenCalled();
    });

    it('prompts user when Run is clicked without selected port', async () => {
        const uno = Device.fromJson({
            fqbn: 'arduino:avr:uno',
            name: 'Arduino Uno',
            description: 'Uno',
            manufacturer: 'Arduino',
            pins: [],
            capabilities: [],
            vendors: []
        });
        selectedDevice.set(uno);
        selectedPort.set(undefined);

        render(MainPage);
        await new Promise(r => setTimeout(r, 20));

        const runBtn = screen.getByRole('button', { name: /Run/i });
        await fireEvent.click(runBtn);

        expect(alertSpy).toHaveBeenCalledWith('Please select a port first.');
        expect(mockGui.arduino.upload).not.toHaveBeenCalled();
    });

    it('compiles and uploads code when device and port are selected and Run is clicked', async () => {
        const uno = Device.fromJson({
            fqbn: 'arduino:avr:uno',
            name: 'Arduino Uno',
            description: 'Uno',
            manufacturer: 'Arduino',
            pins: [],
            capabilities: [],
            vendors: []
        });
        selectedDevice.set(uno);
        selectedPort.set('/dev/ttyACM0');

        render(MainPage);
        await new Promise(r => setTimeout(r, 20));

        const runBtn = screen.getByRole('button', { name: /Run/i });
        await fireEvent.click(runBtn);

        expect(mockGui.arduino.compile).toHaveBeenCalled();
        expect(mockGui.arduino.upload).toHaveBeenCalledWith(
            '/tmp/build/output.hex',
            expect.objectContaining({
                fqbn: 'arduino:avr:uno',
                port: '/dev/ttyACM0'
            })
        );
    });

    it('alerts user when compilation throws an error', async () => {
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const uno = Device.fromJson({
            fqbn: 'arduino:avr:uno',
            name: 'Arduino Uno',
            description: 'Uno',
            manufacturer: 'Arduino',
            pins: [],
            capabilities: [],
            vendors: []
        });
        selectedDevice.set(uno);

        mockGui.arduino.compile.mockRejectedValueOnce(new Error('Syntax Error on line 4'));

        render(MainPage);
        await new Promise(r => setTimeout(r, 20));

        const compileBtn = screen.getByRole('button', { name: /Compile/i });
        await fireEvent.click(compileBtn);

        expect(alertSpy).toHaveBeenCalled();
        consoleErrorSpy.mockRestore();
    });
});
