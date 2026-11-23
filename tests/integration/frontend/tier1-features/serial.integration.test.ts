import { beforeEach, describe, expect, it } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';

describe('Tier 1: Serial Communication Feature Coverage (Happy Path E2E)', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC1.17: should open serial connection on specified port and baud rate', async () => {
        const arduino = await env.createArduinoRuntime();

        expect(await arduino.isSerialOpen()).toBe(false);
        await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });

        expect(await arduino.isSerialOpen()).toBe(true);
        expect(env.arduinoCLI.getActiveSerialPort()).toBe('/dev/ttyACM0');
        expect(env.arduinoCLI.getActiveSerialBaudRate()).toBe(9600);
    });

    it('TC1.18: should receive asynchronous incoming serial data stream via serial-data event', async () => {
        const arduino = await env.createArduinoRuntime();
        const receivedData: string[] = [];

        arduino.onSerialDataRecieved(data => {
            receivedData.push(data);
        });

        await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });

        // Simulate incoming hardware bytes
        env.arduinoCLI.emitSerialData('Sensor: 1024\r\n');
        env.arduinoCLI.emitSerialData('Status: OK\r\n');

        expect(receivedData).toEqual(['Sensor: 1024\r\n', 'Status: OK\r\n']);
    });

    it('TC1.19: should transmit TX string data across active serial connection', async () => {
        const arduino = await env.createArduinoRuntime();
        await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });

        await arduino.sendSerial('SET_LED_ON\n');
        await arduino.sendSerial('SET_SPEED 255\n');

        expect(env.arduinoCLI.getTxHistory()).toEqual(['SET_LED_ON\n', 'SET_SPEED 255\n']);
    });

    it('TC1.20: should dynamically update baud rate on live serial stream', async () => {
        const arduino = await env.createArduinoRuntime();
        await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });

        expect(env.arduinoCLI.getActiveSerialBaudRate()).toBe(9600);

        await arduino.updateBaudRate(115200);
        expect(env.arduinoCLI.getActiveSerialBaudRate()).toBe(115200);
        expect(await arduino.isSerialOpen()).toBe(true);
    });

    it('TC1.21: should close active serial port cleanly and transition to closed state', async () => {
        const arduino = await env.createArduinoRuntime();
        await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });

        expect(await arduino.isSerialOpen()).toBe(true);

        await arduino.closeSerial();
        expect(await arduino.isSerialOpen()).toBe(false);
        expect(env.arduinoCLI.getActiveSerialPort()).toBeNull();
    });

    it('TC1.22: should query isSerialOpen state accurately throughout full connection lifecycle', async () => {
        const arduino = await env.createArduinoRuntime();

        expect(await arduino.isSerialOpen()).toBe(false);

        await arduino.openSerial({ serialPort: 'COM3', baudRate: 115200 });
        expect(await arduino.isSerialOpen()).toBe(true);

        await arduino.closeSerial();
        expect(await arduino.isSerialOpen()).toBe(false);
    });
});
