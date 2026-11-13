import { describe, it, expect, beforeEach } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';

describe('Tier 2: Serial Communication Boundary & Corner Cases E2E', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC2.20: should throw error when attempting to open an already opened serial port', async () => {
        const arduino = await env.createArduinoRuntime();
        await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });

        await expect(
            arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 })
        ).rejects.toThrow('serial monitor is already open');
    });

    it('TC2.21: should throw error when attempting to close or send data when serial port is not open', async () => {
        const arduino = await env.createArduinoRuntime();

        expect(await arduino.isSerialOpen()).toBe(false);

        await expect(arduino.closeSerial()).rejects.toThrow('serial monitor is not open');
        await expect(arduino.sendSerial('TEST_COMMAND')).rejects.toThrow('serial monitor is not open');
        await expect(arduino.updateBaudRate(115200)).rejects.toThrow('serial monitor is not open');
    });

    it('TC2.22: should reject opening non-existent serial port address', async () => {
        const arduino = await env.createArduinoRuntime();

        await expect(
            arduino.openSerial({ serialPort: '/dev/ttyNonExistent', baudRate: 9600 })
        ).rejects.toThrow("Cannot open serial port '/dev/ttyNonExistent': Port not found");
    });

    it('TC2.23: should reject unsupported or invalid baud rate', async () => {
        const arduino = await env.createArduinoRuntime();

        await expect(
            arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 123456789 })
        ).rejects.toThrow('Unsupported baud rate: 123456789');
    });

    it('TC2.24: should handle high-throughput serial flood without dropping packets or crashing', async () => {
        const arduino = await env.createArduinoRuntime();
        const receivedPackets: string[] = [];

        arduino.onSerialDataRecieved(data => {
            receivedPackets.push(data);
        });

        await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 115200 });

        // Flood 100 fast packets
        for (let i = 0; i < 100; i++) {
            env.arduinoCLI.emitSerialData(`PACKET_${i}: ${'X'.repeat(256)}\n`);
        }

        expect(receivedPackets).toHaveLength(100);
        expect(receivedPackets[0]).toContain('PACKET_0:');
        expect(receivedPackets[99]).toContain('PACKET_99:');
    });

    it('TC2.25: should handle serial stream with raw binary null bytes and ANSI escape sequences', async () => {
        const arduino = await env.createArduinoRuntime();
        const received: string[] = [];

        arduino.onSerialDataRecieved(data => {
            received.push(data);
        });

        await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });

        const rawData = '\x00\x01\x02\x1B[31mRed Text\x1B[0m\x00\xFF';
        env.arduinoCLI.emitSerialData(rawData);

        expect(received).toHaveLength(1);
        expect(received[0]).toBe(rawData);
    });
});
