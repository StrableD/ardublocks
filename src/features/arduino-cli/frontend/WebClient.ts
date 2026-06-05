import { Board, Port } from "../types";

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
            // eslint-disable-next-line no-console
            console.error('Error requesting serial port:', error); //TODO: Replace with frontend logger and then remove the eslint disable comment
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
            port.readable?.pipeTo(new WritableStream({
                write(chunk) {
                    const textDecoder = new TextDecoder();
                    callback(textDecoder.decode(chunk));
                }
            }));
        } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Error opening serial port:', error); //TODO: Replace with frontend logger and then remove the eslint disable comment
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
            if(this.writer) {
                await this.writer.close();
                this.writer = undefined;
            }
            await this.serialPort.close();
        } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Error closing serial port:', error); //TODO: Replace with frontend logger and then remove the eslint disable comment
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
            if(this.writer === undefined && this.serialPort.writable) {
                this.writer = this.serialPort.writable.getWriter();
            } else {
                throw new Error('Serial port is not writable or some error with the writer.');
            }
            await this.writer.write(new TextEncoder().encode(data));
        } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Error sending serial data:', error); //TODO: Replace with frontend logger and then remove the eslint disable comment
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
            // eslint-disable-next-line no-console
            console.error('Error updating baud rate:', error); //TODO: Replace with frontend logger and then remove the eslint disable comment
        }
    }

    async uploadCode(_sketchPath: string, _board: Board & Port): Promise<void> {
        throw new Error('Upload functionality is not implemented yet.'); //TODO: Implement upload functionality using WebSerial and WebUSB APIs
    }
}
