import { describe, it, expect, beforeEach } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';

describe('Tier 2: Code Upload Boundary & Corner Cases E2E', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC2.13: should reject upload when sketch path is missing or empty', async () => {
        const arduino = await env.createArduinoRuntime();

        await expect(
            arduino.uploadCode('', {
                fqbn: 'arduino:avr:uno',
                address: '/dev/ttyACM0'
            })
        ).rejects.toThrow('Sketch path is required for upload');
    });

    it('TC2.14: should reject upload when target port address is empty', async () => {
        const arduino = await env.createArduinoRuntime();

        await expect(
            arduino.uploadCode('/tmp/ardublocks-sketch-valid', {
                fqbn: 'arduino:avr:uno',
                address: ''
            })
        ).rejects.toThrow('Upload port is required');
    });

    it('TC2.15: should reject upload when board FQBN is empty', async () => {
        const arduino = await env.createArduinoRuntime();

        await expect(
            arduino.uploadCode('/tmp/ardublocks-sketch-valid', {
                fqbn: '',
                address: '/dev/ttyACM0'
            })
        ).rejects.toThrow('Board FQBN is required for upload');
    });

    it('TC2.16: should fail upload with descriptive error when target port does not exist', async () => {
        const arduino = await env.createArduinoRuntime();

        await expect(
            arduino.uploadCode('/tmp/ardublocks-sketch-valid', {
                fqbn: 'arduino:avr:uno',
                address: '/dev/ttyDisconnectedPort'
            })
        ).rejects.toThrow("Port '/dev/ttyDisconnectedPort' not found. Verify hardware connection.");
    });

    it('TC2.17: should fail upload when port is busy / locked by active serial monitor', async () => {
        const arduino = await env.createArduinoRuntime();

        // Open serial monitor on /dev/ttyACM0
        await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });
        expect(await arduino.isSerialOpen()).toBe(true);

        // Attempt upload while port is open in monitor without closing it
        await expect(
            arduino.uploadCode('/tmp/ardublocks-sketch-valid', {
                fqbn: 'arduino:avr:uno',
                address: '/dev/ttyACM0'
            })
        ).rejects.toThrow("Cannot open port '/dev/ttyACM0': Device or resource busy. Close active serial connections.");
    });

    it('TC2.18: should catch and handle bootloader synchronization timeout error', async () => {
        const arduino = await env.createArduinoRuntime();
        env.arduinoCLI.uploadTimeoutTrigger = '/dev/ttyACM0';

        await expect(
            arduino.uploadCode('/tmp/ardublocks-sketch-valid', {
                fqbn: 'arduino:avr:uno',
                address: '/dev/ttyACM0'
            })
        ).rejects.toThrow('programmer is not responding on port /dev/ttyACM0. Bootloader sync timeout.');
    });

    it('TC2.19: should catch and handle binary flash verification mismatch error', async () => {
        const arduino = await env.createArduinoRuntime();
        env.arduinoCLI.uploadFailureTrigger = 'COM3';

        await expect(
            arduino.uploadCode('/tmp/ardublocks-sketch-valid', {
                fqbn: 'esp32:esp32:esp32',
                address: 'COM3'
            })
        ).rejects.toThrow('Upload failed on port COM3: flashing verification mismatch');
    });
});
