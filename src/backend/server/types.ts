/**
 * API Request/Response types for Arduino Service
 */

import type { BoardInfo } from '@/shared/types/ArduinoService';
import type { Board } from '../link/proto_gen/cc/arduino/cli/commands/v1/Board';
import type { Port } from '../link/proto_gen/cc/arduino/cli/commands/v1/Port';

export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
}

export interface InitRequest {
    serialPort?: string;
    baudRate?: number;
}

export interface CompileRequest {
    code: string;
    board: Board;
}

export interface UploadRequest {
    buildPath: string;
    board: Board & Port;
}

export interface OpenSerialRequest {
    serialPort?: string;
    baudRate?: number;
}

export interface SendSerialRequest {
    data: string;
}

export interface UpdateBaudRateRequest {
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

export type BackendEvent = SerialDataEvent;
