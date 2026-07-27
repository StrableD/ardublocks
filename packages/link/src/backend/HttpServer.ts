import type { Server as HTTPServer } from 'node:http';
import { logger } from '@ardublocks/logging/backend';
import cors from 'cors';
import express, { type Express, type Request, type Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import type { ApiMap } from '../types';
import type { Handler } from './Handler';

/**
 * Implements the {@link Handler} interface using an HTTP server with WebSocket support for event emission.
 * The `HttpHandler` class uses {@link Express} to handle HTTP requests for API routes defined in the {@link ApiMap}, and a {@link WebSocketServer|WebSocket server} to emit events back to connected clients.
 * It manages the lifecycle of the server, allowing it to be started and stopped as needed.
 * The {@link HttpServer} class extends `HttpHandler` and can be used directly as a server implementation for handling API requests and emitting events.
 */
class HttpHandler implements Handler {
    private baseUrl: URL;
    private app: Express;
    private server: HTTPServer | null = null;
    private wsServer: WebSocketServer | null = null;
    private wsClients: Set<WebSocket> = new Set();
    private started = false;

    /**
     * Creates an instance of `HttpHandler` with the specified base URL for the API.
     * The base URL is used to determine the API route prefixes and the port on which the server will listen.
     * If no base URL is provided, it defaults to `http://localhost:3001/api`.
     * @param baseUrl - The base URL for the API, which determines the route prefixes and server port. Defaults to `http://localhost:3001/api`.
     */
    constructor(baseUrl: string = 'http://localhost:3001/api') {
        this.baseUrl = new URL(baseUrl);
        this.app = express();
        this.setupMiddleware();
    }

    private get port() {
        return this.baseUrl.port;
    }

    private setupMiddleware() {
        this.app.use(cors({ origin: true, credentials: true }));
        this.app.use(express.json());
    }

    /**
     * Registers an API route handler on the Express instance.
     *
     * @typeParam API - The {@link ApiMap} schema.
     * @typeParam RouteKey - The route key identifier.
     * @param req - Route descriptor including prefix, route key, and HTTP method.
     * @param handler - Handler function returning a promise resolving to the route response.
     */
    handle<API extends ApiMap, RouteKey extends keyof ApiMap['routes']>(
        req: {
            prefix: API['prefix'];
            route: RouteKey;
            method: API['routes'][RouteKey]['method'];
            body?: API['routes'][RouteKey]['req'];
        },
        handler: (req: API['routes'][RouteKey]['req']) => Promise<API['routes'][RouteKey]['res']>
    ): void {
        switch (req.method) {
            case 'GET':
                this.app.get(`${this.baseUrl.pathname}/${req.prefix}/${req.route}`, async (req: Request, res: Response) => {
                    try {
                        const params = req.query;
                        const result = await handler(params);
                        if (result === undefined) {
                            res.status(204).end();
                            return;
                        }

                        res.json(result);
                    } catch (error) {
                        logger.error('Error handling GET request', {
                            message: error instanceof Error ? error.message : String(error),
                            stack: error instanceof Error ? error.stack : undefined
                        });
                        res.status(500).json(error instanceof Error ? error.message : 'Unknown error');
                    }
                });
                break;
            case 'POST':
                this.app.post(`${this.baseUrl.pathname}/${req.prefix}/${req.route}`, async (req: Request, res: Response) => {
                    try {
                        const result = await handler(req.body);
                        if (result === undefined) {
                            res.status(204).end();
                            return;
                        }

                        res.json(result);
                    } catch (error) {
                        logger.error('Error handling POST request', {
                            message: error instanceof Error ? error.message : String(error),
                            stack: error instanceof Error ? error.stack : undefined
                        });
                        res.status(500).json(error instanceof Error ? error.message : 'Unknown error');
                    }
                });
                break;
            default:
                logger.warn('Unsupported HTTP method', { method: req.method });
                break;
        }
    }

    /**
     * Starts listening on the configured HTTP port and opens the WebSocket server.
     *
     * @returns A promise that resolves when the HTTP server is listening.
     */
    async start(): Promise<void> {
        if (this.started) {
            return;
        }

        this.server = this.app.listen(this.port);
        this.wsServer = new WebSocketServer({ server: this.server, path: `${this.baseUrl.host}/ws` });
        this.wsServer.on('connection', ws => {
            this.wsClients.add(ws);
            ws.on('close', () => {
                this.wsClients.delete(ws);
            });
        });
        this.started = true;
        logger.debug(`Started server under address ${new URL(this.baseUrl)}`);
    }

    /**
     * Emits a real-time event message to all connected WebSocket clients.
     *
     * @param type - The event type name.
     * @param data - The serialized event payload string.
     * @returns A promise that resolves after emitting to active sockets.
     */
    async emit(type: string, data: string): Promise<void> {
        for (const client of this.wsClients) {
            if (client.readyState === WebSocket.OPEN) {
                client.emit(type, data);
            }
        }
    }

    /**
     * Gracefully stops the HTTP and WebSocket servers.
     *
     * @returns A promise that resolves when the servers are closed.
     */
    async stop() {
        return new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('Failed to stop HTTP server within timeout'));
            }, 5000);
            if (this.wsServer) {
                this.wsServer.close();
                this.wsServer = null;
            }
            if (this.server) {
                this.server.close(() => {
                    clearTimeout(timeout);
                    this.server = null;
                    this.started = false;
                    resolve();
                });
            } else {
                clearTimeout(timeout);
                this.started = false;
                resolve();
            }
        });
    }
}

/**
 * The `HttpServer` class extends the {@link HttpHandler} class and implements the {@link Handler} interface, providing a concrete implementation for handling API requests and emitting events using an HTTP server with WebSocket support.
 * It can be used directly as a server implementation to manage API routes and events in applications that require HTTP communication.
 * @see {@link HttpHandler} for the underlying implementation of the HTTP handling logic.
 */
export class HttpServer extends HttpHandler implements Handler {}
