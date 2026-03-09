import { HttpBackendServer } from './server/HttpBackendServer';

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;

const server = new HttpBackendServer(PORT);

/**
 * Start the server and log the endpoints. The server will continue running until the process is terminated.
 */
server.start().then(() => {
    console.log(`ArduBlocks backend server started on port ${PORT}`);
    console.log(`HTTP API: http://localhost:${PORT}/api`);
    console.log(`WebSocket: ws://localhost:${PORT}`);
});

/**
 * Handle graceful shutdown
 */
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully...');
    await server.stop();
    process.exit(0);
});

/**
 * Handle graceful shutdown on Ctrl+C (SIGINT)
 */
process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully...');
    await server.stop();
    process.exit(0);
});
