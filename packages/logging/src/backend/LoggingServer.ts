import { type Handler, Server } from '@ardublocks/link/backend/api';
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
            log: async entry => {
                try {
                    const { level, message, meta } = entry;
                    frontendLogger.log(level, message, { ...meta, origin: 'frontend' });
                } catch (err) {
                    // Fallback to console if the main logger fails
                    console.error('LoggingServer failed to relay log to Winston:', err);
                }
            }
        });
    }
}
