import { ApiMap, ApiRoute, Method } from '@/features/link/types';

export enum LogLevel {
    ERROR = 'error',
    WARN = 'warn',
    INFO = 'info',
    DEBUG = 'debug'
}
export interface LogEntry {
    level: LogLevel;
    message: string;
    meta?: Record<string, unknown>;
}

export const LoggingApi = {
    prefix: 'logging',
    routes: {
        log: {
            method: Method.POST,
        } as ApiRoute<LogEntry, void>
    }
} as const satisfies ApiMap;

export type LoggingApi = typeof LoggingApi;