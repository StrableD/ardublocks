vi.mock('@/features/logging/frontend', () => ({
    logger: {
        error: vi.fn(),
        warn: vi.fn(),
        info: vi.fn(),
        debug: vi.fn()
    }
}));

import { WebClient } from '@src/features/arduino-cli/frontend/WebClient';

describe('WebClient - updateBaudRate', () => {
    let originalNavigator: typeof navigator;

    const createMockPort = (overrides?: Partial<SerialPort>): SerialPort => {
        const mockReadable = {
            pipeTo: vi.fn().mockImplementation((_writableStream: WritableStream) => {
                return Promise.resolve();
            }),
            cancel: vi.fn().mockResolvedValue(undefined),
            getReader: vi.fn(),
            locked: false
        };

        const mockWritable = {
            getWriter: vi.fn().mockReturnValue({
                write: vi.fn().mockResolvedValue(undefined),
                close: vi.fn().mockResolvedValue(undefined),
                releaseLock: vi.fn()
            }),
            locked: false,
            abort: vi.fn().mockResolvedValue(undefined)
        };

        return {
            open: vi.fn().mockResolvedValue(undefined),
            close: vi.fn().mockResolvedValue(undefined),
            readable: mockReadable as unknown as ReadableStream<Uint8Array>,
            writable: mockWritable as unknown as WritableStream<Uint8Array>,
            getInfo: vi.fn().mockReturnValue({ usbVendorId: 0x2341, usbProductId: 0x0043 }),
            ...overrides
        } as unknown as SerialPort;
    };

    beforeEach(() => {
        originalNavigator = globalThis.navigator;
        Object.defineProperty(globalThis, 'navigator', {
            value: {
                serial: {
                    requestPort: vi.fn(),
                    getPorts: vi.fn().mockResolvedValue([]),
                    addEventListener: vi.fn(),
                    removeEventListener: vi.fn(),
                    dispatchEvent: vi.fn()
                },
                usb: {
                    requestDevice: vi.fn(),
                    getDevices: vi.fn().mockResolvedValue([])
                }
            },
            writable: true,
            configurable: true
        });
        vi.clearAllMocks();
    });

    afterEach(() => {
        Object.defineProperty(globalThis, 'navigator', {
            value: originalNavigator,
            writable: true,
            configurable: true
        });
    });

    test('throws an error when updating baud rate without an open serial port', async () => {
        const client = new WebClient({ baudRate: 9600 });
        await expect(client.updateBaudRate(115200)).rejects.toThrow('No serial port is currently open.');
    });

    test('throws an error when Web Serial API is not supported', async () => {
        Object.defineProperty(globalThis, 'navigator', {
            value: {},
            writable: true,
            configurable: true
        });
        const client = new WebClient({ baudRate: 9600 });
        await expect(client.updateBaudRate(115200)).rejects.toThrow(
            'Web Serial API is not supported in this browser.'
        );
    });

    test('closes the port and reopens it with the new baud rate', async () => {
        const client = new WebClient({ baudRate: 9600 });
        const mockPort = createMockPort();
        const callback = vi.fn();

        await client.openSerialPort(mockPort, { baudRate: 9600 }, callback);
        expect(mockPort.open).toHaveBeenCalledTimes(1);
        expect(mockPort.open).toHaveBeenCalledWith({ baudRate: 9600 });

        await client.updateBaudRate(115200);

        expect(mockPort.close).toHaveBeenCalledTimes(1);
        expect(mockPort.open).toHaveBeenCalledTimes(2);
        expect(mockPort.open).toHaveBeenLastCalledWith(expect.objectContaining({ baudRate: 115200 }));
    });

    test('closes the serial port before reopening it with the new baud rate', async () => {
        const client = new WebClient({ baudRate: 9600 });
        const executionOrder: string[] = [];

        const mockPort = createMockPort({
            open: vi.fn().mockImplementation(async (options: SerialOptions) => {
                executionOrder.push(`open:${options.baudRate}`);
            }),
            close: vi.fn().mockImplementation(async () => {
                executionOrder.push('close');
            })
        });
        const callback = vi.fn();

        await client.openSerialPort(mockPort, { baudRate: 9600 }, callback);
        expect(executionOrder).toEqual(['open:9600']);

        await client.updateBaudRate(57600);
        expect(executionOrder).toEqual(['open:9600', 'close', 'open:57600']);
    });

    test('closes active writer stream before closing and reopening serial port', async () => {
        const client = new WebClient({ baudRate: 9600 });
        const closeWriterMock = vi.fn().mockResolvedValue(undefined);
        const writeWriterMock = vi.fn().mockResolvedValue(undefined);
        const mockWriter = {
            write: writeWriterMock,
            close: closeWriterMock,
            releaseLock: vi.fn()
        };
        const mockPort = createMockPort({
            writable: {
                getWriter: vi.fn().mockReturnValue(mockWriter),
                locked: false
            } as unknown as WritableStream<Uint8Array>
        });
        const callback = vi.fn();

        await client.openSerialPort(mockPort, { baudRate: 9600 }, callback);
        await client.sendSerialPortData('test payload');
        expect(writeWriterMock).toHaveBeenCalled();

        await client.updateBaudRate(115200);

        expect(closeWriterMock).toHaveBeenCalledTimes(1);
        expect(mockPort.close).toHaveBeenCalledTimes(1);
        expect(mockPort.open).toHaveBeenCalledTimes(2);
    });

    test('reopens the serial port using the stored callback from openSerialPort', async () => {
        const client = new WebClient({ baudRate: 9600 });
        let latestWritableStream: WritableStream | undefined;

        const pipeToMock = vi.fn().mockImplementation((writableStream: WritableStream) => {
            latestWritableStream = writableStream;
            return Promise.resolve();
        });

        const mockPort = createMockPort({
            readable: {
                pipeTo: pipeToMock
            } as unknown as ReadableStream<Uint8Array>
        });
        const callback = vi.fn();

        await client.openSerialPort(mockPort, { baudRate: 9600 }, callback);
        expect(pipeToMock).toHaveBeenCalledTimes(1);

        await client.updateBaudRate(115200);
        expect(pipeToMock).toHaveBeenCalledTimes(2);

        // Verify incoming data on the reopened stream reaches the original callback
        const writer = latestWritableStream?.getWriter();
        expect(writer).toBeDefined();
        await writer?.write(new TextEncoder().encode('reconnected data'));
        expect(callback).toHaveBeenCalledWith('reconnected data');
    });

    test('does not send SET_BAUD_RATE string data when updating baud rate', async () => {
        const client = new WebClient({ baudRate: 9600 });
        const sendSpy = vi.spyOn(client, 'sendSerialPortData');
        const mockPort = createMockPort();
        const callback = vi.fn();

        await client.openSerialPort(mockPort, { baudRate: 9600 }, callback);
        await client.updateBaudRate(115200);

        expect(sendSpy).not.toHaveBeenCalled();
    });

    test('updates baud rate successfully when no callback was provided', async () => {
        const client = new WebClient({ baudRate: 9600 });
        const mockPort = createMockPort();

        await client.openSerialPort(mockPort, { baudRate: 9600 });
        await client.updateBaudRate(115200);

        expect(mockPort.close).toHaveBeenCalledTimes(1);
        expect(mockPort.open).toHaveBeenCalledTimes(2);
        expect(mockPort.open).toHaveBeenLastCalledWith(expect.objectContaining({ baudRate: 115200 }));
    });

    test('logs error if close fails during updateBaudRate', async () => {
        const { logger } = await import('@/features/logging/frontend');
        const client = new WebClient({ baudRate: 9600 });
        const mockPort = createMockPort({
            close: vi.fn().mockRejectedValue(new Error('Close failed'))
        });

        await client.openSerialPort(mockPort, { baudRate: 9600 });
        await client.updateBaudRate(115200);

        expect(logger.error).toHaveBeenCalledWith('Error closing serial port:', expect.any(Error));
    });
});
