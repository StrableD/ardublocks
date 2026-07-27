import { logger } from '@ardublocks/logging/frontend';
import type { Board, Port, SerialDataCallback, SerialOptions } from '../types';

/**
 * Web-specific client for Arduino operations using Web Serial and Web USB APIs.
 */
export class WebClient {
    private serialApi?: Serial;
    private usbApi?: USB;

    private options: SerialOptions;
    private serialPort?: SerialPort;
    private writer?: WritableStreamDefaultWriter;
    private readCallback?: SerialDataCallback;

    constructor(options: SerialOptions = { baudRate: 9600 }) {
        this.serialApi = typeof navigator !== 'undefined' ? navigator.serial : undefined;
        this.usbApi = typeof navigator !== 'undefined' ? navigator.usb : undefined;
        this.options = options;
    }

    /**
     * Ensures that the Web Serial API is available in the current environment.
     *
     * @returns The Serial API instance.
     */
    private ensureSerialSupported(): Serial {
        if (this.serialApi === undefined) {
            throw new Error('Web Serial API is not supported in this browser.');
        }
        return this.serialApi;
    }

    /**
     * Ensures that a serial port is currently open and supported.
     *
     * @returns The currently open SerialPort instance.
     */
    private ensureSerialPortOpen(): SerialPort {
        this.ensureSerialSupported();
        if (this.serialPort === undefined) {
            throw new Error('No serial port is currently open.');
        }
        return this.serialPort;
    }

    /**
     * Closes the active writer stream if one exists.
     */
    private async closeWriter(): Promise<void> {
        if (this.writer) {
            await this.writer.close();
            this.writer = undefined;
        }
    }

    /**
     * Sets up the readable stream pipeline to decode incoming chunks and pass them to the callback.
     */
    private setupReader(): void {
        if (!this.serialPort?.readable) {
            return;
        }
        const textDecoder = new TextDecoder();
        this.serialPort.readable.pipeTo(
            new WritableStream({
                write: (chunk) => {
                    const decoded = textDecoder.decode(chunk);
                    this.readCallback?.(decoded);
                }
            })
        );
    }

    /**
     * Requests and lists available serial ports.
     */
    async listSerialPorts(): Promise<SerialPort[]> {
        const serialApi = this.ensureSerialSupported();
        try {
            await serialApi.requestPort();
        } catch (error) {
            logger.error('Error requesting serial port:', error as Record<string, unknown>);
        }
        return serialApi.getPorts();
    }

    /**
     * Opens a serial port with the specified options and attaches a read callback.
     *
     * @param port - The serial port to open.
     * @param options - Configuration options such as baudRate.
     * @param callback - Optional callback invoked when data is received.
     */
    async openSerialPort(
        port: SerialPort,
        options: SerialOptions,
        callback?: SerialDataCallback
    ): Promise<void> {
        this.ensureSerialSupported();
        try {
            this.options = options;
            if (callback !== undefined) {
                this.readCallback = callback;
            }
            await port.open(options);
            this.serialPort = port;
            this.setupReader();
        } catch (error) {
            logger.error('Error opening serial port:', error as Record<string, unknown>);
        }
    }

    /**
     * Closes the currently open serial port and any active writers.
     */
    async closeSerialPort(): Promise<void> {
        this.ensureSerialPortOpen();
        try {
            await this.closeWriter();
            await this.serialPort?.close();
        } catch (error) {
            logger.error('Error closing serial port:', error as Record<string, unknown>);
        }
    }

    /**
     * Sends data string over the open serial port.
     *
     * @param data - The string data to send.
     */
    async sendSerialPortData(data: string): Promise<void> {
        this.ensureSerialPortOpen();
        try {
            if (this.writer === undefined && this.serialPort?.writable) {
                this.writer = this.serialPort.writable.getWriter();
            } else if (this.writer === undefined) {
                throw new Error('Serial port is not writable or some error with the writer.');
            }
            await this.writer.write(new TextEncoder().encode(data));
        } catch (error) {
            logger.error('Error sending serial data:', error as Record<string, unknown>);
        }
    }

    /**
     * Checks whether a serial port is currently open and has readable/writable streams.
     */
    async isSerialPortOpen(): Promise<boolean> {
        this.ensureSerialSupported();
        return (
            this.serialPort !== undefined &&
            this.serialPort.readable !== null &&
            this.serialPort.writable !== null
        );
    }

    /**
     * Updates the baud rate of the active serial connection by closing and reopening the port.
     *
     * @param baudRate - The new baud rate to set.
     */
    async updateBaudRate(baudRate: number): Promise<void> {
        const port = this.ensureSerialPortOpen();
        try {
            await this.closeSerialPort();
            this.options = { ...this.options, baudRate };
            await this.openSerialPort(port, this.options, this.readCallback);
        } catch (error) {
            logger.error('Error updating baud rate:', error as Record<string, unknown>);
        }
    }

    /**
     * Uploads code to the connected board using Web APIs.
     */
    async uploadCode(_sketchPath: string, _board: Board & Port): Promise<void> {
        throw new Error('Upload functionality is not implemented yet.'); //TODO: Implement upload functionality using WebSerial and WebUSB APIs
    }
}
