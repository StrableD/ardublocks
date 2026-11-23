import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WebClient } from '../../src/frontend/WebClient';

describe('WebClient Unit Tests', () => {
    let mockSerial: {
        requestPort: ReturnType<typeof vi.fn>;
        getPorts: ReturnType<typeof vi.fn>;
    };
    let mockUsb: Record<string, unknown>;
    let client: WebClient;

    beforeEach(() => {
        mockSerial = {
            requestPort: vi.fn().mockResolvedValue({}),
            getPorts: vi.fn().mockResolvedValue([])
        };
        mockUsb = {};

        Object.defineProperty(globalThis.navigator, 'serial', {
            value: mockSerial,
            configurable: true,
            writable: true
        });

        Object.defineProperty(globalThis.navigator, 'usb', {
            value: mockUsb,
            configurable: true,
            writable: true
        });

        client = new WebClient({ baudRate: 115200 });
    });

    it('throws error when Web Serial API is not supported in browser', async () => {
        Object.defineProperty(globalThis.navigator, 'serial', {
            value: undefined,
            configurable: true,
            writable: true
        });

        const unsupportedClient = new WebClient();

        await expect(unsupportedClient.listSerialPorts()).rejects.toThrow('Web Serial API is not supported in this browser.');
        await expect(unsupportedClient.closeSerialPort()).rejects.toThrow('Web Serial API is not supported in this browser.');
        await expect(unsupportedClient.sendSerialPortData('test')).rejects.toThrow('Web Serial API is not supported in this browser.');
        await expect(unsupportedClient.isSerialPortOpen()).rejects.toThrow('Web Serial API is not supported in this browser.');
        await expect(unsupportedClient.updateBaudRate(9600)).rejects.toThrow('Web Serial API is not supported in this browser.');
    });

    it('lists serial ports using browser navigator.serial API', async () => {
        const mockPorts = [{ getInfo: () => ({ usbVendorId: 0x2341 }) }];
        mockSerial.getPorts.mockResolvedValueOnce(mockPorts);

        const ports = await client.listSerialPorts();

        expect(mockSerial.requestPort).toHaveBeenCalled();
        expect(mockSerial.getPorts).toHaveBeenCalled();
        expect(ports).toHaveLength(1);
    });

    it('throws error when closing serial port if none is open', async () => {
        await expect(client.closeSerialPort()).rejects.toThrow('No serial port is currently open.');
    });

    it('throws error when sending data if no serial port is open', async () => {
        await expect(client.sendSerialPortData('DATA\n')).rejects.toThrow('No serial port is currently open.');
    });

    it('returns false for isSerialPortOpen when no port is open', async () => {
        const isOpen = await client.isSerialPortOpen();
        expect(isOpen).toBe(false);
    });

    it('throws error on uploadCode as not implemented yet', async () => {
        await expect(client.uploadCode('/tmp/sketch.hex', {} as unknown as { fqbn: string })).rejects.toThrow('Upload functionality is not implemented yet.');
    });
});
