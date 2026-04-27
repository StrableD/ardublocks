import { HttpBackendServer } from './server/HttpBackendServer';
import { logger } from '@/features/logging/logger';
import { ExtensionBackendOrchestrator } from '@/features/extensions/backend';

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;

const server = new HttpBackendServer(PORT);
const extensionOrchestrator = new ExtensionBackendOrchestrator();

/**
 * Start the server and log the endpoints. The server will continue running until the process is terminated.
 */
extensionOrchestrator.processExtensions().then(() => server.start()).then(() => {
    logger.info(`ArduBlocks backend server started on port ${PORT}`);
    logger.info(`HTTP API: http://localhost:${PORT}/api`);
    logger.info(`WebSocket: ws://localhost:${PORT}`);
});

/**
 * Handle graceful shutdown
 */
process.on('SIGTERM', async () => {
    logger.info('SIGTERM received, shutting down gracefully...');
    await server.stop();
    process.exit(0);
});

/**
 * Handle graceful shutdown on Ctrl+C (SIGINT)
 */
process.on('SIGINT', async () => {
    logger.info('SIGINT received, shutting down gracefully...');
    await server.stop();
    process.exit(0);
});
