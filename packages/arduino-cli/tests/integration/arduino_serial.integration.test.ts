import { describe, expect, it, beforeEach } from 'vitest';
import { ArduinoClient } from '../../src/frontend/ArduinoClient.js';
import { MockWailsIPCBridge } from '../../../../tests/harness/ipc-bridge.js';
import { VirtualArduinoCLI } from '../../../../tests/harness/virtual-arduino-cli.js';

describe('Arduino Serial Communication Integration (Virtual Harness)', () => {
    let bridge: MockWailsIPCBridge;
    let virtualCLI: VirtualArduinoCLI;
    let client: ArduinoClient;

    beforeEach(async () => {
        bridge = new MockWailsIPCBridge();
        virtualCLI = new VirtualArduinoCLI(bridge);
        client = new ArduinoClient();
        await client.init();
    });

    it('opens serial port at specified baud rate and updates state', async () => {
        await client.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 115200 });

        expect(await client.isSerialOpen()).toBe(true);
        expect(virtualCLI.getActiveSerialPort()).toBe('/dev/ttyACM0');
        expect(virtualCLI.getActiveSerialBaudRate()).toBe(115200);

        await client.closeSerial();
        expect(await client.isSerialOpen()).toBe(false);
    });

    it('rejects opening a non-existent serial port', async () => {
        await expect(client.openSerial({ serialPort: '/dev/nonexistent', baudRate: 9600 }))
            .rejects
            .toThrow("Cannot open serial port '/dev/nonexistent': Port not found");
    });

    it('rejects opening serial port when already open', async () => {
        await client.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });

        await expect(client.openSerial({ serialPort: 'COM3', baudRate: 9600 }))
            .rejects
            .toThrow('serial monitor is already open');

        await client.closeSerial();
    });

    it('sends data over active serial connection and tracks history', async () => {
        await client.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });

        await client.sendSerial('PING');
        await client.sendSerial('SET_PIN:13:HIGH');

        const history = virtualCLI.getTxHistory();
        expect(history).toContain('PING');
        expect(history).toContain('SET_PIN:13:HIGH');

        await client.closeSerial();
    });

    it('updates baud rate while serial connection is active', async () => {
        await client.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });
        expect(virtualCLI.getActiveSerialBaudRate()).toBe(9600);

        await client.updateBaudRate(57600);
        expect(virtualCLI.getActiveSerialBaudRate()).toBe(57600);

        await client.closeSerial();
    });

    it('rejects updating baud rate when serial monitor is closed', async () => {
        await expect(client.updateBaudRate(115200))
            .rejects
            .toThrow('serial monitor is not open');
    });

    it('subscribes to incoming serial data events and notifies listener', async () => {
        const receivedData: string[] = [];
        client.onSerialDataRecieved((data: string) => {
            receivedData.push(data);
        });

        await client.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });

        // Simulate incoming data emitted by the virtual hardware
        virtualCLI.emitSerialData('HELLO_FROM_ARDUINO\n');

        expect(receivedData).toContain('HELLO_FROM_ARDUINO\n');

        await client.closeSerial();
    });
});
