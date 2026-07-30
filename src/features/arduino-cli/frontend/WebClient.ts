import { Board, Port } from '../types';
import { logger } from '@/features/logging/frontend';

export class WebClient {
    private serialApi: Serial;
    private usbApi: USB;

    private options: SerialOptions;
    private serialPort?: SerialPort;
    private writer?: WritableStreamDefaultWriter;

    constructor(options = { baudRate: 9600 }) {
        this.serialApi = navigator.serial;
        this.usbApi = navigator.usb;
        this.options = options;
    }

    async listSerialPorts(): Promise<SerialPort[]> {
        if (this.serialApi === undefined) {
            throw new Error('Web Serial API is not supported in this browser.');
        }
        try {
            await this.serialApi.requestPort();
        } catch (error) {
            logger.error('Error requesting serial port:', error as Record<string, unknown>);
        }
        return this.serialApi.getPorts();
    }

    async openSerialPort(port: SerialPort, options: SerialOptions, callback: (data: string) => void): Promise<void> {
        if (this.serialApi === undefined) {
            throw new Error('Web Serial API is not supported in this browser.');
        }
        try {
            await port.open(options);
            this.serialPort = port;
            port.readable?.pipeTo(
                new WritableStream({
                    write(chunk) {
                        const textDecoder = new TextDecoder();
                        callback(textDecoder.decode(chunk));
                    }
                })
            );
        } catch (error) {
            logger.error('Error opening serial port:', error as Record<string, unknown>);
        }
    }

    async closeSerialPort(): Promise<void> {
        if (this.serialApi === undefined) {
            throw new Error('Web Serial API is not supported in this browser.');
        }
        if (this.serialPort === undefined) {
            throw new Error('No serial port is currently open.');
        }
        try {
            if (this.writer) {
                await this.writer.close();
                this.writer = undefined;
            }
            await this.serialPort.close();
        } catch (error) {
            logger.error('Error closing serial port:', error as Record<string, unknown>);
        }
    }

    async sendSerialPortData(data: string): Promise<void> {
        if (this.serialApi === undefined) {
            throw new Error('Web Serial API is not supported in this browser.');
        }
        if (this.serialPort === undefined) {
            throw new Error('No serial port is currently open.');
        }
        try {
            if (this.writer === undefined && this.serialPort.writable) {
                this.writer = this.serialPort.writable.getWriter();
            } else {
                throw new Error('Serial port is not writable or some error with the writer.');
            }
            await this.writer.write(new TextEncoder().encode(data));
        } catch (error) {
            logger.error('Error sending serial data:', error as Record<string, unknown>);
        }
    }

    async isSerialPortOpen(): Promise<boolean> {
        if (this.serialApi === undefined) {
            throw new Error('Web Serial API is not supported in this browser.');
        }
        return this.serialPort !== undefined && this.serialPort.readable !== null && this.serialPort.writable !== null;
    }

    async updateBaudRate(baudRate: number): Promise<void> {
        if (this.serialApi === undefined) {
            throw new Error('Web Serial API is not supported in this browser.');
        }
        if (this.serialPort === undefined) {
            throw new Error('No serial port is currently open.');
        }
        try {
            await this.sendSerialPortData(`SET_BAUD_RATE:${baudRate}`); //TODO: Implement a proper protocol for communicating with the device about baud rate changes and other serial settings instead of sending commands as strings. This is just a placeholder implementation.
        } catch (error) {
            logger.error('Error updating baud rate:', error as Record<string, unknown>);
        }
    }

    async uploadCode(_sketchPath: string, _board: Board & Port): Promise<void> {
        throw new Error('Upload functionality is not implemented yet.'); //TODO: Implement upload functionality using WebSerial and WebUSB APIs
    }
}
