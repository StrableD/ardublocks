import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import { Server as HTTPServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { randomUUID } from 'crypto';
import CliArduinoGrpcClient from '@/features/link/backend';
import { FileSystemExtensionCatalog } from '@/features/extensions/backend';
import type { InitRequest, CompileRequest, UploadRequest, OpenSerialRequest, SendSerialRequest, UpdateBaudRateRequest, BackendEvent } from './types';
import type { ApiResponse } from '@/contracts/types/electron';
import { DeviceServer } from './DeviceServer';
import { logger } from '@/features/logging/logger';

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
export class HttpBackendServer {
    private app: Express;
    private server: HTTPServer | null = null;
    private wss: WebSocketServer | null = null;
    private arduinoService: CliArduinoGrpcClient;
    private clients: Set<WebSocket> = new Set();
    private deviceServer = DeviceServer.getInstance();
    private extensionCatalog = FileSystemExtensionCatalog.getInstance();

    /**
     * Initializes the HTTP backend server and sets up routes and WebSocket connections.
     * @param port - The port number for the communication with the server
     */
    constructor(private port: number = 3001) {
        this.app = express();
        this.arduinoService = new CliArduinoGrpcClient();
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
        this.arduinoService.on('serial-data', (data: string) => {
            this.broadcast({ type: 'serial-data', data });
        });

        this.arduinoService.on('error', (payload: unknown) => {
            logger.error('Arduino service emitted error event', { payload });
        });
    }

    /**
     * Broadcasts an event to all connected WebSocket clients.
     * @param event - The {@link BackendEvent} to pass on to the clients
     */
    private broadcast(event: BackendEvent) {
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
        // Health check
        this.app.get('/health', (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'health-check';
            res.json({ status: 'ok', correlationId, operation, timestamp: Date.now() }); // DISCUSSION: Is this enough for a health check? Maybe we should also check if the Arduino service is responsive?
        });

        // Frontend error reporting
        this.app.post('/api/errors', (req: RequestWithContext, res: Response) => {
            const serverCorrelationId = req.correlationId || randomUUID();
            try {
                const { message, stack, correlationId: clientCorrelationId, timestamp } = req.body;
                logger.error('Frontend error reported', {
                    message,
                    stack,
                    correlationId: serverCorrelationId,
                    relatedRequestId: clientCorrelationId || 'unknown',
                    timestamp,
                    source: 'frontend'
                });
                const response: ApiResponse = {
                    success: true,
                    requestId: serverCorrelationId,
                    timestamp: Date.now()
                };
                res.json(response);
            } catch (error) {
                logger.error('Error while processing frontend error report', {
                    correlationId: serverCorrelationId,
                    error: error instanceof Error ? error.message : String(error),
                    stack: error instanceof Error ? error.stack : undefined
                });
                const response: ApiResponse = {
                    success: false,
                    error: 'Failed to log error',
                    requestId: serverCorrelationId,
                    timestamp: Date.now()
                };
                res.status(500).json(response);
            }
        });

        // Initialize Arduino service
        this.app.post('/api/init', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'init';
            try {
                const { serialPort, baudRate }: InitRequest = req.body;
                await this.arduinoService.init({ serialPort: serialPort || '', baudRate: baudRate || 9600 });
                const response: ApiResponse = {
                    success: true,
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                logger.info('Arduino service initialized', { correlationId, operation });
                res.json(response);
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                logger.error('Failed to initialize Arduino service', {
                    correlationId,
                    operation,
                    error: errorMessage,
                    stack: error instanceof Error ? error.stack : undefined
                });
                const response: ApiResponse = {
                    success: false,
                    error: errorMessage,
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // Check if service is ready
        this.app.get('/api/ready', (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'ready';
            try {
                const ready = this.arduinoService.isReady();
                const response: ApiResponse<boolean> = { success: true, data: ready, requestId: correlationId, timestamp: Date.now(), operation };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // Get Arduino CLI version
        this.app.get('/api/version', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'version';
            try {
                const version = await this.arduinoService.getVersion();
                const response: ApiResponse<string> = { success: true, data: version, requestId: correlationId, timestamp: Date.now(), operation };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // List connected boards
        this.app.get('/api/boards', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'boards';
            try {
                const boards = await this.arduinoService.listBoards();
                const response: ApiResponse = { success: true, data: boards, requestId: correlationId, timestamp: Date.now(), operation };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // Install a arduino platform
        this.app.post('/api/install-platform', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'install-platform';
            try {
                const { platform_id }: { platform_id: string } = req.body;
                await this.arduinoService.installPlatform(platform_id);
                const response: ApiResponse = { success: true, requestId: correlationId, timestamp: Date.now(), operation };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // List installed devices
        this.app.get('/api/installed-devices', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'installed-devices';
            try {
                const devices = await this.arduinoService.listInstalledBoards();
                const response: ApiResponse = { success: true, data: devices, requestId: correlationId, timestamp: Date.now(), operation };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // Compile code
        this.app.post('/api/compile', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'compile';
            try {
                const { code, board }: CompileRequest = req.body;
                logger.info('Compile started', { correlationId, operation, board });
                const buildPath = await this.arduinoService.compileCode(code, board);
                const response: ApiResponse<string> = {
                    success: true,
                    data: buildPath,
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                logger.info('Compile succeeded', { correlationId, operation, buildPath });
                res.json(response);
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                logger.error('Compile failed', {
                    correlationId,
                    operation,
                    error: errorMessage,
                    stack: error instanceof Error ? error.stack : undefined
                });
                const response: ApiResponse = {
                    success: false,
                    error: errorMessage,
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // Upload code
        this.app.post('/api/upload', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'upload';
            try {
                const { buildPath, board }: UploadRequest = req.body;
                logger.info('Upload started', { correlationId, operation, board });
                await this.arduinoService.uploadCode(buildPath, board);
                const response: ApiResponse = {
                    success: true,
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                logger.info('Upload succeeded', { correlationId, operation });
                res.json(response);
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                logger.error('Upload failed', {
                    correlationId,
                    operation,
                    error: errorMessage,
                    stack: error instanceof Error ? error.stack : undefined
                });
                const response: ApiResponse = {
                    success: false,
                    error: errorMessage,
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // Open serial connection
        this.app.post('/api/serial/open', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'serial-open';
            try {
                const { serialPort, baudRate }: OpenSerialRequest = req.body;
                await this.arduinoService.openSerial(
                    data => {
                        // Data is forwarded via WebSocket through event handlers
                        this.broadcast({ type: 'serial-data', data });
                    },
                    serialPort && baudRate ? { serialPort, baudRate } : undefined
                );
                const response: ApiResponse = { success: true, requestId: correlationId, timestamp: Date.now(), operation };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // Close serial connection
        this.app.post('/api/serial/close', async (_req: RequestWithContext, res: Response) => {
            const correlationId = _req.correlationId || randomUUID();
            const operation = 'serial-close';
            try {
                await this.arduinoService.closeSerial();
                const response: ApiResponse = { success: true, requestId: correlationId, timestamp: Date.now(), operation };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // Send serial data
        this.app.post('/api/serial/send', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'serial-send';
            try {
                const { data }: SendSerialRequest = req.body;
                await this.arduinoService.sendSerial(data);
                const response: ApiResponse = { success: true, requestId: correlationId, timestamp: Date.now(), operation };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // Check if serial is open
        this.app.get('/api/serial/status', (_req: RequestWithContext, res: Response) => {
            const correlationId = _req.correlationId || randomUUID();
            const operation = 'serial-status';
            try {
                const isOpen = this.arduinoService.isSerialOpen();
                const response: ApiResponse<boolean> = { success: true, requestId: correlationId, timestamp: Date.now(), operation, data: isOpen };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        // Update baud rate
        this.app.post('/api/serial/baudrate', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'serial-baudrate';
            try {
                const { baudRate }: UpdateBaudRateRequest = req.body;
                await this.arduinoService.updateBaudRate(baudRate);
                const response: ApiResponse = { success: true, requestId: correlationId, timestamp: Date.now(), operation };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        this.app.get('/api/devices', async (_req: RequestWithContext, res: Response) => {
            const correlationId = _req.correlationId || randomUUID();
            const operation = 'devices-list';
            try {
                const devices = await this.deviceServer.getLoadedDevices();
                const response: ApiResponse = { success: true, requestId: correlationId, timestamp: Date.now(), operation, data: devices };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        this.app.get('/api/device/:fqbn', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'device-get';
            try {
                const { fqbn } = req.params;
                if (!fqbn) {
                    const response: ApiResponse = { success: false, error: 'FQBN parameter is required', requestId: correlationId, timestamp: Date.now(), operation };
                    res.status(400).json(response);
                    return;
                }
                if (Array.isArray(fqbn)) {
                    const response: ApiResponse = { success: false, error: 'FQBN parameter must be a single value', requestId: correlationId, timestamp: Date.now(), operation };
                    res.status(400).json(response);
                    return;
                }
                const device = await this.deviceServer.getDeviceByFQBN(fqbn);
                if (device) {
                    const response: ApiResponse = { success: true, requestId: correlationId, timestamp: Date.now(), operation, data: device };
                    res.json(response);
                } else {
                    const response: ApiResponse = { success: false, error: 'Device not found', requestId: correlationId, timestamp: Date.now(), operation };
                    res.status(404).json(response);
                }
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
        });

        this.app.get('/api/extensions', async (req: RequestWithContext, res: Response) => {
            const correlationId = req.correlationId || randomUUID();
            const operation = 'extensions-list';
            try {
                const extensions = await this.extensionCatalog.listExtensions();
                const response: ApiResponse = {
                    success: true,
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation,
                    data: extensions
                };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    requestId: correlationId,
                    timestamp: Date.now(),
                    operation
                };
                res.status(500).json(response);
            }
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
            this.arduinoService.cleanup().catch(err => {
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
