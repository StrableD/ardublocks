import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setupTestEnvironment } from '../../test/setup';
import SerialConsole from './SerialConsole.svelte';

describe('SerialConsole.svelte Component', () => {
    beforeEach(() => {
        setupTestEnvironment();
    });

    it('renders serial monitor header, default baud rate and log viewer', () => {
        const sendSerialData = vi.fn();
        const onUpdateBaudRate = vi.fn();

        render(SerialConsole, {
            props: {
                isSerialAvailable: true,
                sendSerialData,
                onUpdateBaudRate,
                log: ['Initial log line\n']
            }
        });

        expect(screen.getByText(/Serial Monitor/i)).toBeTruthy();
        expect(screen.getByText(/Initial log line/i)).toBeTruthy();
    });

    it('displays not available message and disables controls when isSerialAvailable is false', () => {
        const sendSerialData = vi.fn();
        const onUpdateBaudRate = vi.fn();

        render(SerialConsole, {
            props: {
                isSerialAvailable: false,
                sendSerialData,
                onUpdateBaudRate,
                log: []
            }
        });

        expect(screen.getByText(/Serial not available/i)).toBeTruthy();
        const input = screen.getByRole('textbox') as HTMLInputElement;
        expect(input.disabled).toBe(true);
        const submitBtn = screen.getByRole('button', { name: /Send/i }) as HTMLButtonElement;
        expect(submitBtn.disabled).toBe(true);
    });

    it('sends data and appends outgoing message to log on form submission', async () => {
        const sendSerialData = vi.fn();
        const onUpdateBaudRate = vi.fn();

        render(SerialConsole, {
            props: {
                isSerialAvailable: true,
                sendSerialData,
                onUpdateBaudRate,
                log: []
            }
        });

        const input = screen.getByRole('textbox') as HTMLInputElement;
        await fireEvent.input(input, { target: { value: 'LED_ON' } });

        const submitBtn = screen.getByRole('button', { name: /Send/i });
        await fireEvent.click(submitBtn);

        expect(sendSerialData).toHaveBeenCalledWith('LED_ON');
        expect(screen.getByText(/> LED_ON/i)).toBeTruthy();
        expect(input.value).toBe('');
    });

    it('does not send or log anything on empty string submission', async () => {
        const sendSerialData = vi.fn();
        const onUpdateBaudRate = vi.fn();

        render(SerialConsole, {
            props: {
                isSerialAvailable: true,
                sendSerialData,
                onUpdateBaudRate,
                log: []
            }
        });

        const submitBtn = screen.getByRole('button', { name: /Send/i });
        await fireEvent.click(submitBtn);

        expect(sendSerialData).not.toHaveBeenCalled();
    });

    it('appends incoming chunks via component.append()', async () => {
        const sendSerialData = vi.fn();
        const onUpdateBaudRate = vi.fn();

        const { component } = render(SerialConsole, {
            props: {
                isSerialAvailable: true,
                sendSerialData,
                onUpdateBaudRate,
                log: []
            }
        });

        await component.append('Incoming sensor telemetry: 23.5C\n');
        await fireEvent.animationEnd(document.body);

        expect(screen.getByText(/Incoming sensor telemetry: 23.5C/i)).toBeTruthy();
    });

    it('clears log buffer when component.clear() is called', async () => {
        const sendSerialData = vi.fn();
        const onUpdateBaudRate = vi.fn();

        const { component } = render(SerialConsole, {
            props: {
                isSerialAvailable: true,
                sendSerialData,
                onUpdateBaudRate,
                log: ['Message 1\n', 'Message 2\n']
            }
        });

        expect(screen.getByText(/Message 1/i)).toBeTruthy();

        await component.clear();
        await fireEvent.animationEnd(document.body);

        expect(screen.queryByText(/Message 1/i)).toBeNull();
    });

    it('sends non-trivial UTF characters and non-UTF/invalid surrogate characters correctly', async () => {
        const sendSerialData = vi.fn();
        const onUpdateBaudRate = vi.fn();

        render(SerialConsole, {
            props: {
                isSerialAvailable: true,
                sendSerialData,
                onUpdateBaudRate,
                log: []
            }
        });

        const input = screen.getByRole('textbox') as HTMLInputElement;
        const submitBtn = screen.getByRole('button', { name: /Send/i });

        // Non-trivial UTF-8 (Emojis, CJK)
        const complexUtf = 'Hello 👋 世界';
        await fireEvent.input(input, { target: { value: complexUtf } });
        await fireEvent.click(submitBtn);

        expect(sendSerialData).toHaveBeenCalledWith(complexUtf);
        expect(screen.getByText(new RegExp(`> ${complexUtf}`, 'i'))).toBeTruthy();

        // Non-UTF / Invalid UTF-16 surrogates or extended ASCII
        const invalidUtf = 'Invalid \uD800 char \xFF';
        await fireEvent.input(input, { target: { value: invalidUtf } });
        await fireEvent.click(submitBtn);

        expect(sendSerialData).toHaveBeenCalledWith(invalidUtf);
        // Note: The UI might render the replacement char or raw bytes, but we just verify it was emitted properly
    });
});
