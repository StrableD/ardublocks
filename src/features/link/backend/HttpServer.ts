import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import { Server as HTTPServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { randomUUID } from 'crypto';
import type { ApiResponse } from '@/contracts/types/electron';
import { logger } from '@/features/logging/logger';
import { Server } from './Server';
import { BackendEvent } from '../../arduino-cli/types';

/**
 * Extended Request interface to include correlationId and startTime added by middleware.
 */
interface RequestWithContext extends Request {
    correlationId?: string;
    startTime?: number;
}

/**
 * HTTP/WebSocket server for web deployments.
 * Provides REST API endpoints and WebSocket for real-time communication.
 */
export class HttpServer extends Server {
    private app: Express;
    private server: HTTPServer | null = null;
    private wss: WebSocketServer | null = null;
    private clients: Set<WebSocket> = new Set();

    /**
     * Initializes the HTTP backend server and sets up routes and WebSocket connections.
     * @param port - The port number for the communication with the server
     */
    constructor(private port: number = 3001) {
        super();
        this.app = express();
        this.setupMiddleware();
        this.setupRoutes();
        this.setupArduinoEventHandlers();
    }

    /**
     * Sets up middleware for the Express app.
     * Currently includes CORS, JSON body parsing, and correlationId tracking middleware.
     */
    private setupMiddleware() {
        this.app.use(cors());
        this.app.use(express.json());

        // Middleware to generate and track correlationId for each request
        this.app.use((req: RequestWithContext, _res: Response, next) => {
            const correlationId = randomUUID();
            const startTime = Date.now();

            // Store correlationId and startTime in request object for use in route handlers
            req.correlationId = correlationId;
            req.startTime = startTime;

            logger.debug('Request started', {
                correlationId,
                method: req.method,
                path: req.path
            });

            next();
        });
    }

    /**
     * Sets up event handlers for the Arduino service to forward events to connected WebSocket clients.
     */
    private setupArduinoEventHandlers() {
        // Forward Arduino service events to connected WebSocket clients
        this.arduinoServer.on('serial-data', (data: string) => {
            this.handleBackendEvent({ type: 'serial-data', data });
        });

        this.arduinoServer.on('error', (payload: unknown) => {
            logger.error('Arduino service emitted error event', { payload });
            this.handleBackendEvent({ type: 'error', data: payload });
        });
    }

    protected handleBackendEvent(event: BackendEvent): void {
        const message = JSON.stringify(event);
        this.clients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(message);
            }
        });
    }

    /**
     * Sets up REST API routes for the Express app.
     * Includes endpoints for health check, Arduino service initialization, version retrieval, board listing, code compilation, code uploading, and serial communication management.
     */
    private setupRoutes() {
        for (const [namespace, routes] of Object.entries(this.Routes)) {
            routes.forEach(route => {
                const path = `/api/${namespace}/${route.name}` + route.arguments ? `/${route.arguments!.map(arg => `:${arg}`).join('/')}` : '';
                if (route.method === 'GET') {
                    this.app.get(path, async (req: RequestWithContext, res: Response) => {
                        try {
                            const result = await route.handler(req.body);
                            const response: ApiResponse = {
                                success: true,
                                data: result,
                                requestId: req.correlationId || randomUUID(),
                                timestamp: Date.now(),
                                operation: `${namespace}-${route.name}`
                            };
                            res.json(response);
                        } catch (error) {
                            const response: ApiResponse = {
                                success: false,
                                error: error instanceof Error ? error.message : 'Unknown error',
                                requestId: req.correlationId || randomUUID(),
                                timestamp: Date.now(),
                                operation: `${namespace}-${route.name}`
                            };
                            res.status(500).json(response);
                        }
                    });
                } else if (route.method === 'POST') {
                    this.app.post(path, async (req: RequestWithContext, res: Response) => {
                        try {
                            await route.handler(req.body);
                            const response: ApiResponse = {
                                success: true,
                                requestId: req.correlationId || randomUUID(),
                                timestamp: Date.now(),
                                operation: `${namespace}-${route.name}`
                            };
                            res.json(response);
                        } catch (error) {
                            const response: ApiResponse = {
                                success: false,
                                error: error instanceof Error ? error.message : 'Unknown error',
                                requestId: req.correlationId || randomUUID(),
                                timestamp: Date.now(),
                                operation: `${namespace}-${route.name}`
                            };
                            res.status(500).json(response);
                        }
                    });
                }
            });
        }

        // Health check
        this.app.get('/health', (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'health-check';
            res.json({ status: 'ok', correlationId, operation, timestamp: Date.now() }); // DISCUSSION: Is this enough for a health check? Maybe we should also check if the Arduino service is responsive?
        });
    }

    /**
     * Starts the HTTP backend server.
     * It uses the {@link port} specified in the constructor for communication.
     * @returns A {@link Promise} resolving when the server is started.
     */
    async start(): Promise<void> {
        return new Promise(resolve => {
            this.server = this.app.listen(this.port, () => {
                logger.info(`Backend HTTP server running on port ${this.port}`);

                if (!this.server) {
                    throw new Error('Failed to start server');
                }
                // Set up WebSocket server
                this.wss = new WebSocketServer({ server: this.server });

                this.wss.on('connection', (ws: WebSocket) => {
                    this.clients.add(ws);
                    logger.debug('WebSocket client connected', {
                        activeClients: this.clients.size
                    });

                    ws.on('close', () => {
                        this.clients.delete(ws);
                        logger.debug('WebSocket client disconnected', {
                            activeClients: this.clients.size
                        });
                    });

                    ws.on('error', error => {
                        logger.error('WebSocket error:', error);
                        this.clients.delete(ws);
                    });
                });

                resolve();
            });
        });
    }

    /**
     * Stops the HTTP backend server and cleans up resources.
     * @returns A {@link Promise} resolving when the server is stopped and all resources are cleaned up.
     */
    async stop(): Promise<void> {
        return new Promise((resolve, reject) => {
            logger.info('Stopping HTTP backend server...');

            // Cleanup Arduino service (stop daemon)
            this.arduinoServer.cleanup().catch(err => {
                logger.error('Error cleaning up Arduino service:', err);
            });

            // Close all WebSocket connections
            this.clients.forEach(client => client.close());
            this.clients.clear();

            if (this.wss) {
                this.wss.close();
            }

            if (this.server) {
                this.server.close(err => {
                    if (err) reject(err);
                    else resolve();
                });
            } else {
                resolve();
            }
        });
    }
}
