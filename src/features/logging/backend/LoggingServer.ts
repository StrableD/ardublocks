import { Server } from '@/features/link/backend/Server';
import { Handler } from '@/features/link/backend/Handler';
import { LoggingApi } from '../api';
import { frontendLogger } from './logger';

/**
 * Server-side implementation to receive logs from the frontend.
 * Relays frontend logs to the centralized Winston logger.
 */
export class LoggingServer extends Server<LoggingApi> {
    /**
     * Initializes a new instance of the LoggingServer.
     * @param handler - The handler to process logging requests.
     */
    constructor(handler: Handler) {
        super(LoggingApi, handler);

        this.setupHandlers({
            log: async (entry) => {
                try {
                    const { level, message, meta } = entry;
                    frontendLogger.log(level, message, { ...meta, origin: 'frontend' });
                } catch (err) {
                    // Fallback to console if the main logger fails
                    // eslint-disable-next-line no-console
                    console.error('LoggingServer failed to relay log to Winston:', err);
                }
            }
        });
    }
}
