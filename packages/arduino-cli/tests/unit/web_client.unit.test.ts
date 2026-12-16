import { logger } from '@ardublocks/logging/frontend';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WebClient } from '../../src/frontend/WebClient';

describe('WebClient Unit Tests', () => {
    let mockSerial: {
        requestPort: ReturnType<typeof vi.fn>;
        getPorts: ReturnType<typeof vi.fn>;
    };
    let client: WebClient;

    beforeEach(() => {
        vi.clearAllMocks();
        mockSerial = {
            requestPort: vi.fn().mockResolvedValue({}),
            getPorts: vi.fn().mockResolvedValue([])
        };

        Object.defineProperty(globalThis.navigator, 'serial', {
            value: mockSerial,
            configurable: true,
            writable: true
        });

        client = new WebClient({ baudRate: 115200 });
    });

    it('constructs with default options when none are provided', () => {
        const defaultClient = new WebClient();
        expect(defaultClient).toBeDefined();
    });

    describe('error cases when Web Serial API is unavailable', () => {
        beforeEach(() => {
            Object.defineProperty(globalThis.navigator, 'serial', {
                value: undefined,
                configurable: true,
                writable: true
            });
        });

        it('throws descriptive error on every serial operation', async () => {
            const noSerialClient = new WebClient();
            await expect(noSerialClient.listSerialPorts()).rejects.toThrow('Web Serial API is not supported in this browser.');
            await expect(noSerialClient.closeSerialPort()).rejects.toThrow('Web Serial API is not supported in this browser.');
            await expect(noSerialClient.sendSerialPortData('test')).rejects.toThrow('Web Serial API is not supported in this browser.');
            await expect(noSerialClient.isSerialPortOpen()).rejects.toThrow('Web Serial API is not supported in this browser.');
            await expect(noSerialClient.updateBaudRate(9600)).rejects.toThrow('Web Serial API is not supported in this browser.');
        });
    });

    describe('listSerialPorts', () => {
        it('requests port and returns list of serial ports', async () => {
            const mockPort = { getInfo: () => ({ usbVendorId: 0x2341 }) } as unknown as SerialPort;
            mockSerial.getPorts.mockResolvedValueOnce([mockPort]);

            const ports = await client.listSerialPorts();
            expect(mockSerial.requestPort).toHaveBeenCalled();
            expect(mockSerial.getPorts).toHaveBeenCalled();
            expect(ports).toEqual([mockPort]);
        });

        it('logs error when requestPort rejects but continues to return getPorts', async () => {
            const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
            mockSerial.requestPort.mockRejectedValueOnce(new Error('User cancelled'));
            mockSerial.getPorts.mockResolvedValueOnce([]);

            const ports = await client.listSerialPorts();
            expect(loggerSpy).toHaveBeenCalledWith('Error requesting serial port:', expect.any(Error));
            expect(ports).toEqual([]);
        });
    });

    describe('openSerialPort and streaming reader', () => {
        it('opens port, sets options, and processes incoming stream data through callback', async () => {
            const mockReadable = {
                pipeTo: vi.fn().mockImplementation((writableStream: WritableStream<Uint8Array>) => {
                    return new Promise<void>(resolve => {
                        // Create a mock stream to trigger write callback
                        const writer = writableStream.getWriter();
                        const encoder = new TextEncoder();
                        writer.write(encoder.encode('HELLO_ARDUINO\n')).then(() => resolve());
                    });
                })
            };

            const mockPort = {
                open: vi.fn().mockResolvedValue(undefined),
                readable: mockReadable,
                writable: {}
            } as unknown as SerialPort;

            const receivedData: string[] = [];
            await client.openSerialPort(mockPort, { baudRate: 57600 }, (data: string) => {
                receivedData.push(data);
            });

            expect(mockPort.open).toHaveBeenCalledWith({ baudRate: 57600 });
            expect(mockReadable.pipeTo).toHaveBeenCalled();
            expect(receivedData).toContain('HELLO_ARDUINO\n');
        });

        it('handles port without readable stream gracefully during open', async () => {
            const mockPort = {
                open: vi.fn().mockResolvedValue(undefined),
                readable: null,
                writable: {}
            } as unknown as SerialPort;

            await expect(client.openSerialPort(mockPort, { baudRate: 9600 })).resolves.not.toThrow();
        });

        it('logs error when port.open throws', async () => {
            const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
            const mockPort = {
                open: vi.fn().mockRejectedValue(new Error('Port busy')),
                readable: null,
                writable: {}
            } as unknown as SerialPort;

            await client.openSerialPort(mockPort, { baudRate: 9600 });
            expect(loggerSpy).toHaveBeenCalledWith('Error opening serial port:', expect.any(Error));
        });
    });

    describe('sendSerialPortData', () => {
        it('throws error when no port has been opened', async () => {
            await expect(client.sendSerialPortData('TEST')).rejects.toThrow('No serial port is currently open.');
        });

        it('writes encoded string to port writable stream and reuses writer on subsequent calls', async () => {
            const mockWriter = {
                write: vi.fn().mockResolvedValue(undefined),
                close: vi.fn().mockResolvedValue(undefined)
            };
            const mockPort = {
                open: vi.fn().mockResolvedValue(undefined),
                readable: { pipeTo: vi.fn() },
                writable: {
                    getWriter: vi.fn().mockReturnValue(mockWriter)
                }
            } as unknown as SerialPort;

            await client.openSerialPort(mockPort, { baudRate: 9600 });
            await client.sendSerialPortData('MSG1');
            await client.sendSerialPortData('MSG2');

            expect(mockPort.writable?.getWriter).toHaveBeenCalledTimes(1);
            expect(mockWriter.write).toHaveBeenCalledTimes(2);
        });

        it('logs error when writable stream is not available on serialPort', async () => {
            const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
            const mockPort = {
                open: vi.fn().mockResolvedValue(undefined),
                readable: { pipeTo: vi.fn() },
                writable: null
            } as unknown as SerialPort;

            await client.openSerialPort(mockPort, { baudRate: 9600 });
            await client.sendSerialPortData('FAIL');

            expect(loggerSpy).toHaveBeenCalledWith('Error sending serial data:', expect.any(Error));
        });

        it('logs error when writer.write throws', async () => {
            const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
            const mockWriter = {
                write: vi.fn().mockRejectedValue(new Error('Write buffer overflow')),
                close: vi.fn().mockResolvedValue(undefined)
            };
            const mockPort = {
                open: vi.fn().mockResolvedValue(undefined),
                readable: { pipeTo: vi.fn() },
                writable: {
                    getWriter: vi.fn().mockReturnValue(mockWriter)
                }
            } as unknown as SerialPort;

            await client.openSerialPort(mockPort, { baudRate: 9600 });
            await client.sendSerialPortData('FAIL_DATA');

            expect(loggerSpy).toHaveBeenCalledWith('Error sending serial data:', expect.any(Error));
        });
    });

    describe('closeSerialPort and isSerialPortOpen', () => {
        it('returns false for isSerialPortOpen when no port is open', async () => {
            expect(await client.isSerialPortOpen()).toBe(false);
        });

        it('returns true when port is open with active readable and writable streams', async () => {
            const mockPort = {
                open: vi.fn().mockResolvedValue(undefined),
                readable: { pipeTo: vi.fn() },
                writable: {}
            } as unknown as SerialPort;

            await client.openSerialPort(mockPort, { baudRate: 9600 });
            expect(await client.isSerialPortOpen()).toBe(true);
        });

        it('returns false when port streams are null', async () => {
            const mockPort = {
                open: vi.fn().mockResolvedValue(undefined),
                readable: null,
                writable: {}
            } as unknown as SerialPort;

            await client.openSerialPort(mockPort, { baudRate: 9600 });
            expect(await client.isSerialPortOpen()).toBe(false);
        });

        it('closes writer and port successfully', async () => {
            const mockWriter = {
                write: vi.fn().mockResolvedValue(undefined),
                close: vi.fn().mockResolvedValue(undefined)
            };
            const mockPort = {
                open: vi.fn().mockResolvedValue(undefined),
                close: vi.fn().mockResolvedValue(undefined),
                readable: { pipeTo: vi.fn() },
                writable: {
                    getWriter: vi.fn().mockReturnValue(mockWriter)
                }
            } as unknown as SerialPort;

            await client.openSerialPort(mockPort, { baudRate: 9600 });
            await client.sendSerialPortData('DATA');
            await client.closeSerialPort();

            expect(mockWriter.close).toHaveBeenCalled();
            expect(mockPort.close).toHaveBeenCalled();
        });

        it('logs error when port.close fails', async () => {
            const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
            const mockPort = {
                open: vi.fn().mockResolvedValue(undefined),
                close: vi.fn().mockRejectedValue(new Error('Hardware disconnected')),
                readable: { pipeTo: vi.fn() },
                writable: {}
            } as unknown as SerialPort;

            await client.openSerialPort(mockPort, { baudRate: 9600 });
            await client.closeSerialPort();

            expect(loggerSpy).toHaveBeenCalledWith('Error closing serial port:', expect.any(Error));
        });
    });

    describe('updateBaudRate', () => {
        it('closes port and reopens with updated baud rate and previous callback', async () => {
            const mockPort = {
                open: vi.fn().mockResolvedValue(undefined),
                close: vi.fn().mockResolvedValue(undefined),
                readable: { pipeTo: vi.fn() },
                writable: {}
            } as unknown as SerialPort;

            const callback = vi.fn();
            await client.openSerialPort(mockPort, { baudRate: 9600 }, callback);
            await client.updateBaudRate(115200);

            expect(mockPort.close).toHaveBeenCalled();
            expect(mockPort.open).toHaveBeenLastCalledWith(expect.objectContaining({ baudRate: 115200 }));
        });

        it('logs error if reopening fails during updateBaudRate', async () => {
            const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
            const mockPort = {
                open: vi.fn().mockResolvedValue(undefined),
                close: vi.fn().mockResolvedValue(undefined),
                readable: { pipeTo: vi.fn() },
                writable: {}
            } as unknown as SerialPort;

            await client.openSerialPort(mockPort, { baudRate: 9600 });
            vi.spyOn(client, 'openSerialPort').mockRejectedValueOnce(new Error('Failed to reopen'));
            await client.updateBaudRate(115200);

            expect(loggerSpy).toHaveBeenCalledWith('Error updating baud rate:', expect.any(Error));
        });
    });

    describe('uploadCode', () => {
        it('throws not implemented error', async () => {
            await expect(client.uploadCode('/sketch.bin', {} as unknown as { fqbn: string })).rejects.toThrow('Upload functionality is not implemented yet.');
        });
    });
});
