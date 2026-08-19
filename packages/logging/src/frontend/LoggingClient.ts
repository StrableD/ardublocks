import { LogLevel } from '../api';
// Using the Wails generated binding
import { Log } from '../bindings/ardublocks/packages/logging/backend/loggingservice';

/**
 * Frontend logger client.
 * Provides a standard logging interface that sends data to the backend via Wails bindings.
 */
export class LoggingClient {
    private async remoteLog(level: LogLevel, message: string, meta?: Record<string, unknown>) {
        const isDev = typeof window !== 'undefined' && window.__ARDUBLOCKS_ENV__?.NODE_ENV === 'development';
        if (isDev) {
            console[level](`[Remote] ${message}`, meta || '');
        }

        try {
            // Wails binding call
            await Log({ level, message, meta });
        } catch (err) {
            console.error('Failed to send log to backend', err);
        }
    }

    setupGlobalHandlers() {
        if (typeof window === 'undefined') return;

        window.addEventListener('error', event => {
            this.error('Unhandled UI Exception', {
                message: event.message,
                stack: event.error?.stack
            });
        });

        window.addEventListener('unhandledrejection', event => {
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
