import { Client } from '@/features/link/frontend/Client';
import { LoggingApi, LogLevel } from '../api';
import { Transport } from '@/features/link/frontend';

/**
 * Frontend logger client.
 * Provides a standard logging interface that sends data to the backend via the link.
 */
export class LoggingClient extends Client<LoggingApi> {
    constructor(transport: Transport) {
        super(LoggingApi, transport);
    }

    private async remoteLog(level: LogLevel, message: string, meta?: Record<string, unknown>) {
        // Use a safe check for development mode. 
        // Most bundlers replace process.env.NODE_ENV, but we check if it exists first.
        const isDev = typeof process !== 'undefined' 
            ? process.env?.NODE_ENV !== 'production' 
            : true; 

        if (isDev) {
            // eslint-disable-next-line no-console
            console[level](`[Remote] ${message}`, meta || '');
        }
        
        try {
            await this.call('log', { level, message, meta });
        } catch (err) {
            // eslint-disable-next-line no-console
            console.error('Failed to send log to backend', err);
        }
    }

    /**
     * Attaches global listeners to capture unhandled exceptions and promise rejections.
     * This ensures that even unexpected crashes are sent to the backend logs.
     */
    setupGlobalHandlers() {
        window.addEventListener('error', (event) => {
            this.error('Unhandled UI Exception', { 
                message: event.message, 
                stack: event.error?.stack 
            });
        });

        window.addEventListener('unhandledrejection', (event) => {
            this.error('Unhandled Promise Rejection', { reason: event.reason });
        });
    }

    error(message: string, meta?: Record<string, unknown>) { return this.remoteLog(LogLevel.ERROR, message, meta); }
    warn(message: string, meta?: Record<string, unknown>) { return this.remoteLog(LogLevel.WARN, message, meta); }
    info(message: string, meta?: Record<string, unknown>) { return this.remoteLog(LogLevel.INFO, message, meta); }
    debug(message: string, meta?: Record<string, unknown>) { return this.remoteLog(LogLevel.DEBUG, message, meta); }
}

// You would typically export a singleton instance initialized with your transport
// export const frontendLogger = new LoggingClient(yourTransportInstance);
