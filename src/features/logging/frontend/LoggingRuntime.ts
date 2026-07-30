import { RuntimeOptions } from '@/features/link/frontend/Runtime';
import { LogLevel } from '../api';
import { LoggingClient } from './LoggingClient';

export type LoggingRuntimeOptions = RuntimeOptions;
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
    private options?: LoggingRuntimeOptions;
    private buffer: BufferedLog[] = [];
    private isInitializing = false;

    constructor() {
        this.init({});
    }

    /**
     * Initializes the runtime by detecting the environment and loading the correct transport.
     */
    async init(options: LoggingRuntimeOptions): Promise<void> {
        this.options = options;

        if (this.client || this.isInitializing) return;
        this.isInitializing = true;

        try {
            const isElectron = typeof window !== 'undefined' && Boolean(window.electron);

            let transport;
            if (isElectron) {
                const { IpcClient } = await import('@/features/link/frontend/IpcClient');
                transport = new IpcClient();
            } else {
                const { HttpClient } = await import('@/features/link/frontend/HttpClient');
                const { getDefaultBackendApiUrl } = await import('@/features/link');
                transport = new HttpClient(getDefaultBackendApiUrl());
            }
            this.client = new LoggingClient(transport);
            await this.flushBuffer();
            this.client.setupGlobalHandlers();
        } catch (error) {
            // eslint-disable-next-line no-console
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
        const isDev = typeof window !== 'undefined' && window.__ARDUBLOCKS_ENV__?.NODE_ENV === 'development';

        if (isDev) {
            // eslint-disable-next-line no-console
            console[level](`[Logging] ${message}`, meta);
        }
        if (this.client) {
            this.client[level](message, meta).catch((error) => {
                // eslint-disable-next-line no-console
                console.error('[LoggingRuntime] Logging to the backend failed:', error);
            });
        } else {
            this.buffer.push({ level, message, meta, timestamp: Date.now() });
        }
    }

    private async flushBuffer(): Promise<void> {
        if (!this.client) return;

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
