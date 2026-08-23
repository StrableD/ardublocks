import { LogLevel } from '../api';
// Using the Wails generated binding
import { Log } from '../bindings/ardublocks/packages/logging/backend/loggingservice';

/**
 * Frontend logger client.
 * Provides a standard logging interface that sends data to the backend via Wails bindings.
 */
export class LoggingClient {
    private async remoteLog(level: LogLevel, message: string, meta?: Record<string, unknown>) {
        // @ts-ignore
        const isDev = typeof (globalThis as any).window !== 'undefined' && (globalThis as any).window.__ARDUBLOCKS_ENV__?.NODE_ENV === 'development';
        if (isDev) {
            console[level as string as 'error' | 'warn' | 'info' | 'debug'](`[Remote] ${message}`, meta || '');
        }

        try {
            // Wails binding call
            await Log({ level: level as any, message, meta });
        } catch (err) {
            console.error('Failed to send log to backend', err);
        }
    }

    setupGlobalHandlers() {
        if (typeof (globalThis as any).window === 'undefined') return;

        (globalThis as any).window.addEventListener('error', (event: any) => {
            this.error('Unhandled UI Exception', {
                message: event.message,
                stack: event.error?.stack
            });
        });

        (globalThis as any).window.addEventListener('unhandledrejection', (event: any) => {
            this.error('Unhandled Promise Rejection', { reason: event.reason });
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
