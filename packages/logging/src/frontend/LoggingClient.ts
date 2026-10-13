import { LogLevel } from '../api';
// Using the Wails generated binding
import { Log } from '../bindings/ardublocks/packages/logging/backend/loggingservice';

function serializeValue(val: unknown): unknown {
    if (val === undefined || val === null) return val;
    if (val instanceof Error) {
        return {
            name: val.name,
            message: val.message,
            stack: val.stack,
            cause: val.cause ? serializeValue(val.cause) : undefined
        };
    }
    if (typeof val !== 'object') return val;
    if (Array.isArray(val)) {
        return val.map(serializeValue);
    }
    const res: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
        res[k] = serializeValue(v);
    }
    if ('message' in (val as any) && res.message === undefined) {
        res.message = String((val as any).message);
    }
    if ('stack' in (val as any) && res.stack === undefined) {
        res.stack = String((val as any).stack);
    }
    if ('name' in (val as any) && res.name === undefined) {
        res.name = String((val as any).name);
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
        // @ts-ignore
        const isDev = typeof (globalThis as any).window !== 'undefined' && (globalThis as any).window.__ARDUBLOCKS_ENV__?.NODE_ENV === 'development';
        if (isDev) {
            console[level as string as 'error' | 'warn' | 'info' | 'debug'](`[Remote] ${message}`, meta || '');
        }

        try {
            // Wails binding call
            await Log({ level: level as any, message, meta: serializedMeta });
        } catch (err) {
            console.error('Failed to send log to backend', err);
        }
    }

    setupGlobalHandlers() {
        if (typeof (globalThis as any).window === 'undefined') return;

        (globalThis as any).window.addEventListener('error', (event: any) => {
            this.error('Unhandled UI Exception', {
                message: event.message,
                stack: event.error?.stack || event.error?.message
            });
        });

        (globalThis as any).window.addEventListener('unhandledrejection', (event: any) => {
            const reason = event.reason;
            let reasonMeta: any;
            if (reason instanceof Error) {
                reasonMeta = {
                    name: reason.name,
                    message: reason.message,
                    stack: reason.stack
                };
            } else if (typeof reason === 'string') {
                reasonMeta = { message: reason };
            } else if (typeof reason === 'object' && reason !== null) {
                reasonMeta = serializeValue(reason);
            } else {
                reasonMeta = { message: String(reason) };
            }
            this.error('Unhandled Promise Rejection', { reason: reasonMeta });
        });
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
