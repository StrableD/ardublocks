import { type ApiMap, type ApiRoute, Method } from '@ardublocks/link';

/**
 * Supported severity levels for logging.
 */
export enum LogLevel {
    ERROR = 'error',
    WARN = 'warn',
    INFO = 'info',
    DEBUG = 'debug'
}

/**
 * Structured log entry payload received from frontend or internal components.
 */
export interface LogEntry {
    /** The severity level of the log message. */
    level: LogLevel;
    /** Human-readable log message. */
    message: string;
    /** Additional contextual metadata attached to the log event. */
    meta?: Record<string, unknown>;
}

/**
 * API route definitions for remote frontend-to-backend logging.
 */
export const LoggingApi = {
    prefix: 'logging',
    routes: {
        log: {
            method: Method.POST
        } as ApiRoute<LogEntry, void>
    }
} as const satisfies ApiMap;

export type LoggingApi = typeof LoggingApi;
