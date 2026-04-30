/**
 * API Request/Response types for Arduino Service
 */

import type { BoardInfo } from '@/contracts/types/ArduinoService';
import type { Board } from '@/features/arduino-cli/backend/proto_gen/cc/arduino/cli/commands/v1/Board';
import type { Port } from '@/features/arduino-cli/backend/proto_gen/cc/arduino/cli/commands/v1/Port';
import type { ApiResponse } from '@/contracts/types/electron';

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

// Response types
export type InitResponse = ApiResponse<void>;
export type IsReadyResponse = ApiResponse<boolean>;
export type VersionResponse = ApiResponse<string>;
export type ListBoardsResponse = ApiResponse<BoardInfo[]>;
export type CompileResponse = ApiResponse<string>;
export type UploadResponse = ApiResponse<void>;
export type OpenSerialResponse = ApiResponse<void>;
export type CloseSerialResponse = ApiResponse<void>;
export type SendSerialResponse = ApiResponse<void>;
export type IsSerialOpenResponse = ApiResponse<boolean>;
export type UpdateBaudRateResponse = ApiResponse<void>;

// Events
export interface SerialDataEvent {
    type: 'serial-data';
    data: string;
}

export interface SerialErrrorEvent {
    type: 'error';
    data: unknown;
}

export type BackendEvent = SerialDataEvent | SerialErrrorEvent;

