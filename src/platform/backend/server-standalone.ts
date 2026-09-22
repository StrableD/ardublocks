/**
 * Standalone HTTP and WebSocket backend server entry point.
 * Starts all backend services (Arduino CLI, Devices, Extensions) over HTTP/WS and handles process termination signals.
 */

import { createHttpServer } from '@/features/link/backend';
import { logger } from '@/features/logging/backend';

void (async () => {
    const servers = await createHttpServer();

    /**
     * Handle graceful shutdown
     */
    process.on('SIGTERM', async () => {
        logger.info('SIGTERM received, shutting down gracefully...');
        await Promise.all(Object.values(servers).map(server => server.stop()));
        process.exit(0);
    });

    /**
     * Handle graceful shutdown on Ctrl+C (SIGINT)
     */
    process.on('SIGINT', async () => {
        logger.info('SIGINT received, shutting down gracefully...');
        await Promise.all(Object.values(servers).map(server => server.stop()));
        process.exit(0);
    });
})();
