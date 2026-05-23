import { ServerFactory } from '@/features/link/backend';
import { logger } from '@/features/logging/logger';

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;

void (async () => {
    const servers = await ServerFactory.createHttpServer(`http://localhost:${PORT}/api`);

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
