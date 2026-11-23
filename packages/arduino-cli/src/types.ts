/**
 * API Request/Response types for Arduino Service
 */

import type { Board, BoardInfo } from './bindings/ardublocks/packages/arduino-cli/backend/models';

export type { Board, BoardInfo };
export type Port = { address?: string; port?: string; protocol?: string };
export type Library = Record<string, unknown>;
export type Platform = Record<string, unknown>;

/**
 * Options for serial communication.
 */
export interface SerialOptions {
    /** The serial port to use for communication. */
    serialPort?: string;
    /** The baud rate for the serial communication. */
    baudRate?: number;
}

/**
 * Request types for the Init endpoint.
 * The Init endpoint can optionally accept a {@link serialPort} and {@link baudRate} to automatically open a serial connection upon initialization.
 * The response from the endpoint is {@link InitResponse}
 */
export interface InitRequest {
    /** The serial port to open upon initialization */
    serialPort?: string;
    /** The baud rate to use for the serial connection */
    baudRate?: number;
}

/**
 * Request types for the Compile endpoint.
 * The Compile endpoint requires the [source code]{@link code} to compile and the [target board]{@link board} information.
 * The response from the endpoint is {@link CompileResponse}
 */
export interface CompileRequest {
    /** The source code to compile */
    code: string;
    /** The target board information */
    board: Board;
}

/**
 * Request types for the Upload endpoint.
 * The Upload endpoint requires the [build path]{@link buildPath} where the compiled binary is located and the [target board and port information]{@link board}.
 * The response from the endpoint is {@link UploadResponse}
 */
export interface UploadRequest {
    /** The path to the compiled binary */
    buildPath: string;
    /** The target board and port information */
    board: Board & Port;
}

/**
 * Request types for the OpenSerial endpoint.
 * The OpenSerial endpoint can optionally accept a {@link serialPort} and {@link baudRate} to specify which serial port to open and at what baud rate.
 * If not provided, it will attempt to open the default serial port with a default baud rate.
 * The response from the endpoint is {@link OpenSerialResponse}
 */
export interface OpenSerialRequest {
    /** The serial port to open */
    serialPort?: string;
    /** The baud rate to use for the serial connection */
    baudRate?: number;
}

/**
 * Request types for the SendSerial endpoint.
 * The SendSerial endpoint requires the [data]{@link data} to send over the serial connection.
 * The response from the endpoint is {@link SendSerialResponse}
 */
export interface SendSerialRequest {
    /** The data to send over the serial connection */
    data: string;
}

/**
 * Request types for the UpdateBaudRate endpoint.
 * The UpdateBaudRate endpoint requires the new [baud rate]{@link baudRate} to set for the serial connection.
 * The response from the endpoint is {@link UpdateBaudRateResponse}
 */
export interface UpdateBaudRateRequest {
    /** The new baud rate to set for the serial connection */
    baudRate: number;
}

/** Response type for initialization. */
export type InitResponse = undefined;

/** Response type indicating readiness status. */
export type IsReadyResponse = boolean;

/** Response type containing CLI version string. */
export type VersionResponse = string;

/** Response type containing discovered boards. */
export type ListBoardsResponse = BoardInfo[];

/** Response containing the build output directory path or compilation result. */
export type CompileResponse = string;

/** Response payload for the sketch upload endpoint. */
export type UploadResponse = undefined;

/** Response payload for opening a serial monitor connection. */
export type OpenSerialResponse = undefined;

/** Response payload for closing the active serial monitor connection. */
export type CloseSerialResponse = undefined;

/** Response payload for transmitting serial data. */
export type SendSerialResponse = undefined;

/** Response indicating whether a serial connection is currently open. */
export type IsSerialOpenResponse = boolean;

/** Response payload for updating the serial monitor baud rate. */
export type UpdateBaudRateResponse = undefined;

/**
 * Event emitted when new incoming data is received from the active serial port.
 */
export interface SerialDataEvent {
    /** Event discriminator for serial data stream. */
    type: 'serial-data';
    /** String chunk received from the serial connection. */
    data: string;
}

/**
 * Event emitted when a serial communication error occurs.
 */
export interface SerialErrrorEvent {
    /** Event discriminator for serial error. */
    type: 'error';
    /** Error payload or error message details. */
    data: unknown;
}

/**
 * Union of backend stream and status events.
 */
export type BackendEvent = SerialDataEvent | SerialErrrorEvent;

/** Callback function invoked when incoming serial data is received. */
export type SerialDataCallback = (data: string) => void;
