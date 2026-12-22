import { LogLevel } from '../api';
// Using the Wails generated binding
import { Log } from '../bindings/ardublocks/packages/logging/backend/loggingservice';
import type * as $models from '../bindings/ardublocks/packages/logging/backend/models.js';

function serializeValue(val: unknown): unknown {
    if (val === undefined || val === null) {
        return val;
    }
    if (val instanceof Error) {
        return {
            name: val.name,
            message: val.message,
            stack: val.stack,
            cause: val.cause ? serializeValue(val.cause) : undefined
        };
    }
    if (typeof val !== 'object') {
        return val;
    }
    if (Array.isArray(val)) {
        return val.map(serializeValue);
    }
    const res: Record<string, unknown> = {};
    const record = val as Record<string, unknown>;
    for (const [k, v] of Object.entries(record)) {
        res[k] = serializeValue(v);
    }
    if ('message' in record && res.message === undefined) {
        res.message = String(record.message);
    }
    if ('stack' in record && res.stack === undefined) {
        res.stack = String(record.stack);
    }
    if ('name' in record && res.name === undefined) {
        res.name = String(record.name);
    }
    return res;
}

/**
 * Frontend logger client.
 * Provides a standard logging interface that sends data to the backend via Wails bindings.
 */
export class LoggingClient {
    private async remoteLog(level: LogLevel, message: string, meta?: Record<string, unknown>) {
        const serializedMeta = meta ? (serializeValue(meta) as Record<string, unknown>) : undefined;
        const win = typeof window !== 'undefined' ? (window as unknown as { __ARDUBLOCKS_ENV__?: { NODE_ENV?: string } }) : undefined;
        const isDev = win?.__ARDUBLOCKS_ENV__?.NODE_ENV === 'development';
        if (isDev) {
            // biome-ignore lint/suspicious/noConsole: Dev console transport
            console[level as 'error' | 'warn' | 'info' | 'debug'](`[Remote] ${message}`, meta || '');
        }

        try {
            // Wails binding call
            await Log({ level: level as unknown as $models.LogLevel, message, meta: serializedMeta });
        } catch (err) {
            // biome-ignore lint/suspicious/noConsole: Fallback when backend logging is unavailable
            console.error('Failed to send log to backend', err);
        }
    }

    setupGlobalHandlers(): () => void {
        if (typeof window === 'undefined') {
            return () => {};
        }

        const onError = (event: ErrorEvent) => {
            this.error('Unhandled UI Exception', {
                message: event.message,
                stack: event.error?.stack || event.error?.message
            });
        };

        const onUnhandledRejection = (event: PromiseRejectionEvent) => {
            const reason = event.reason;
            let reasonMeta: Record<string, unknown>;
            if (reason instanceof Error) {
                reasonMeta = {
                    name: reason.name,
                    message: reason.message,
                    stack: reason.stack
                };
            } else if (typeof reason === 'string') {
                reasonMeta = { message: reason };
            } else if (typeof reason === 'object' && reason !== null) {
                reasonMeta = serializeValue(reason) as Record<string, unknown>;
            } else {
                reasonMeta = { message: String(reason) };
            }
            this.error('Unhandled Promise Rejection', { reason: reasonMeta });
        };

        window.addEventListener('error', onError);
        window.addEventListener('unhandledrejection', onUnhandledRejection);

        return () => {
            window.removeEventListener('error', onError);
            window.removeEventListener('unhandledrejection', onUnhandledRejection);
        };
    }

    error(message: string, meta?: Record<string, unknown>) {
        return this.remoteLog(LogLevel.ERROR, message, meta);
    }
    warn(message: string, meta?: Record<string, unknown>) {
        return this.remoteLog(LogLevel.WARN, message, meta);
    }
    info(message: string, meta?: Record<string, unknown>) {
        return this.remoteLog(LogLevel.INFO, message, meta);
    }
    debug(message: string, meta?: Record<string, unknown>) {
        return this.remoteLog(LogLevel.DEBUG, message, meta);
    }
}
