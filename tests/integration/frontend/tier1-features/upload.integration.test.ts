import { beforeEach, describe, expect, it } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';

describe('Tier 1: Code Upload Feature Coverage (Happy Path E2E)', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC1.12: should upload compiled binary to target board and serial port', async () => {
        const arduino = await env.createArduinoRuntime();
        const sketch = 'void setup() { pinMode(13, OUTPUT); } void loop() { digitalWrite(13, HIGH); }';

        const buildPath = await arduino.compileCode(sketch, { fqbn: 'arduino:avr:uno', name: 'Arduino Uno' });
        expect(buildPath).toBeDefined();

        await arduino.uploadCode(buildPath, {
            fqbn: 'arduino:avr:uno',
            name: 'Arduino Uno',
            address: '/dev/ttyACM0'
        });

        expect(env.arduinoCLI.getUploadCount()).toBe(1);
    });

    it('TC1.13: should forward correct FQBN and port address to backend uploader', async () => {
        const arduino = await env.createArduinoRuntime();
        const buildPath = '/tmp/ardublocks-sketch-test-upload';

        await arduino.uploadCode(buildPath, {
            fqbn: 'arduino:avr:nano',
            name: 'Arduino Nano',
            address: '/dev/ttyACM0'
        });

        const uploadCalls = env.bridge.getCallsForMethod(2333595043); // UploadCode
        expect(uploadCalls).toHaveLength(1);
        expect(uploadCalls[0].args[0]).toBe(buildPath);
        expect(uploadCalls[0].args[1].fqbn).toBe('arduino:avr:nano');
        expect(uploadCalls[0].args[2]).toBe('/dev/ttyACM0');
    });

    it('TC1.14: should upload to Windows COM port (COM3)', async () => {
        const arduino = await env.createArduinoRuntime();
        const buildPath = '/tmp/ardublocks-sketch-test-esp32';

        await arduino.uploadCode(buildPath, {
            fqbn: 'esp32:esp32:esp32',
            name: 'ESP32 Dev Module',
            address: 'COM3'
        });

        expect(env.arduinoCLI.getUploadCount()).toBe(1);
    });

    it('TC1.15: should complete upload cycle and allow consecutive flashes', async () => {
        const arduino = await env.createArduinoRuntime();
        const buildPath = '/tmp/ardublocks-sketch-consecutive';

        await arduino.uploadCode(buildPath, {
            fqbn: 'arduino:avr:uno',
            address: '/dev/ttyACM0'
        });
        await arduino.uploadCode(buildPath, {
            fqbn: 'arduino:avr:uno',
            address: '/dev/ttyACM0'
        });

        expect(env.arduinoCLI.getUploadCount()).toBe(2);
    });

    it('TC1.16: should verify successful upload state transitions', async () => {
        const arduino = await env.createArduinoRuntime();
        const buildPath = '/tmp/ardublocks-sketch-state-check';

        const uploadPromise = arduino.uploadCode(buildPath, {
            fqbn: 'arduino:avr:uno',
            address: '/dev/ttyACM0'
        });

        await expect(uploadPromise).resolves.toBeUndefined();
        expect(env.arduinoCLI.getUploadCount()).toBe(1);
    });

    it('TC1.17: should support port field fallback when address is omitted', async () => {
        env.arduinoCLI.addPort({
            address: '/dev/ttyUSB0',
            protocol: 'serial'
        });

        const arduino = await env.createArduinoRuntime();
        const buildPath = '/tmp/ardublocks-sketch-port-field';

        await arduino.uploadCode(buildPath, {
            fqbn: 'arduino:avr:uno',
            name: 'Arduino Uno',
            port: '/dev/ttyUSB0'
        } as unknown as { fqbn: string; address: string });

        const uploadCalls = env.bridge.getCallsForMethod(2333595043); // UploadCode
        const lastCall = uploadCalls[uploadCalls.length - 1];
        expect(lastCall.args[2]).toBe('/dev/ttyUSB0');
    });
});
