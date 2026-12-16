import { LogLevel } from '../api';
import { LoggingClient } from './LoggingClient';

export type LoggingRuntimeOptions = Record<string, unknown>;
interface BufferedLog {
    level: LogLevel;
    message: string;
    meta?: Record<string, unknown>;
    timestamp: number;
}

/**
 * The Logging Runtime manages the lifecycle of the logging system.
 * It handles dynamic transport initialization and buffers logs until ready.
 */
export class LoggingRuntime {
    protected client?: LoggingClient;
    private buffer: BufferedLog[] = [];
    private isInitializing = false;

    constructor() {
        this.init({});
    }

    /**
     * Initializes the runtime by detecting the environment and loading the correct transport.
     */
    async init(_options?: LoggingRuntimeOptions): Promise<void> {
        if (this.client || this.isInitializing) {
            return;
        }
        this.isInitializing = true;

        try {
            // Instantiate directly since Wails bindings are used
            this.client = new LoggingClient();
            await this.flushBuffer();
            this.client.setupGlobalHandlers();
        } catch (error) {
            // biome-ignore lint/suspicious/noConsole: Fallback during runtime init failure
            console.error('[LoggingRuntime] Initialization failed:', error);
        } finally {
            this.isInitializing = false;
        }
    }

    info(message: string, meta?: Record<string, unknown>): void {
        this.log(LogLevel.INFO, message, meta);
    }

    warn(message: string, meta?: Record<string, unknown>): void {
        this.log(LogLevel.WARN, message, meta);
    }

    error(message: string, meta?: Record<string, unknown>): void {
        this.log(LogLevel.ERROR, message, meta);
    }

    debug(message: string, meta?: Record<string, unknown>): void {
        this.log(LogLevel.DEBUG, message, meta);
    }

    private log(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
        const win = typeof window !== 'undefined' ? (window as unknown as { __ARDUBLOCKS_ENV__?: { NODE_ENV?: string } }) : undefined;
        const isDev = win?.__ARDUBLOCKS_ENV__?.NODE_ENV === 'development';

        if (isDev) {
            // biome-ignore lint/suspicious/noConsole: Dev console transport
            console[level](`[Logging] ${message}`, meta);
        }
        if (this.client) {
            this.client[level](message, meta).catch(error => {
                // biome-ignore lint/suspicious/noConsole: Fallback when remote backend logging fails
                console.error('[LoggingRuntime] Logging to the backend failed:', error);
            });
        } else {
            this.buffer.push({ level, message, meta, timestamp: Date.now() });
        }
    }

    private async flushBuffer(): Promise<void> {
        if (!this.client) {
            return;
        }

        const items = [...this.buffer];
        this.buffer = [];

        for (const item of items) {
            await this.client[item.level](item.message, {
                ...item.meta,
                _bufferedAt: item.timestamp
            }).catch(() => {});
        }
    }
}

/**
 * Singleton instance for the application.
 */
export const logger = new LoggingRuntime();
