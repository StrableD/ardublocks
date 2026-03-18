import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import { Server as HTTPServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import CliArduinoGrpcClient from '@/backend/link/CliArduinoGrpcClient';
import type { InitRequest, CompileRequest, UploadRequest, OpenSerialRequest, SendSerialRequest, UpdateBaudRateRequest, BackendEvent } from './types';
import type { ApiResponse } from '@/shared/types/electron';
import { DeviceServer } from './DeviceServer';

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
     * Currently includes CORS and JSON body parsing middleware.
     */
    private setupMiddleware() {
        this.app.use(cors());
        this.app.use(express.json());
    }

    /**
     * Sets up event handlers for the Arduino service to forward events to connected WebSocket clients.
     */
    private setupArduinoEventHandlers() {
        // Forward Arduino service events to connected WebSocket clients
        this.arduinoService.on('serial-data', (data: string) => {
            this.broadcast({ type: 'serial-data', data });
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
        this.app.get('/health', (_req: Request, res: Response) => {
            res.json({ status: 'ok' }); // DISCUSSION: Is this enough for a health check? Maybe we should also check if the Arduino service is responsive?
        });

        // Initialize Arduino service
        this.app.post('/api/init', async (req: Request, res: Response) => {
            try {
                const { serialPort, baudRate }: InitRequest = req.body;
                await this.arduinoService.init({ serialPort: serialPort || '', baudRate: baudRate || 9600 });
                const response: ApiResponse = { success: true };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // Check if service is ready
        this.app.get('/api/ready', (_req: Request, res: Response) => {
            try {
                const ready = this.arduinoService.isReady();
                const response: ApiResponse<boolean> = { success: true, data: ready };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // Get Arduino CLI version
        this.app.get('/api/version', async (_req: Request, res: Response) => {
            try {
                const version = await this.arduinoService.getVersion();
                const response: ApiResponse<string> = { success: true, data: version };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // List connected boards
        this.app.get('/api/boards', async (_req: Request, res: Response) => {
            try {
                const boards = await this.arduinoService.listBoards();
                const response: ApiResponse = { success: true, data: boards };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // Install a arduino platform
        this.app.post('/api/install-platform', async (req: Request, res: Response) => {
            try {
                const { platform_id }: { platform_id: string } = req.body;
                await this.arduinoService.installPlatform(platform_id);
                const response: ApiResponse = { success: true };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // List installed devices
        this.app.get('/api/installed-devices', async (_req: Request, res: Response) => {
            try {
                const devices = await this.arduinoService.listInstalledBoards();
                const response: ApiResponse = { success: true, data: devices };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // Compile code
        this.app.post('/api/compile', async (req: Request, res: Response) => {
            try {
                const { code, board }: CompileRequest = req.body;
                const buildPath = await this.arduinoService.compileCode(code, board);
                const response: ApiResponse<string> = { success: true, data: buildPath };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // Upload code
        this.app.post('/api/upload', async (req: Request, res: Response) => {
            try {
                const { buildPath, board }: UploadRequest = req.body;
                await this.arduinoService.uploadCode(buildPath, board);
                const response: ApiResponse = { success: true };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // Open serial connection
        this.app.post('/api/serial/open', async (req: Request, res: Response) => {
            try {
                const { serialPort, baudRate }: OpenSerialRequest = req.body;
                await this.arduinoService.openSerial(
                    data => {
                        // Data is forwarded via WebSocket through event handlers
                        this.broadcast({ type: 'serial-data', data });
                    },
                    serialPort && baudRate ? { serialPort, baudRate } : undefined
                );
                const response: ApiResponse = { success: true };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // Close serial connection
        this.app.post('/api/serial/close', async (_req: Request, res: Response) => {
            try {
                await this.arduinoService.closeSerial();
                const response: ApiResponse = { success: true };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // Send serial data
        this.app.post('/api/serial/send', async (req: Request, res: Response) => {
            try {
                const { data }: SendSerialRequest = req.body;
                await this.arduinoService.sendSerial(data);
                const response: ApiResponse = { success: true };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // Check if serial is open
        this.app.get('/api/serial/status', (_req: Request, res: Response) => {
            try {
                const isOpen = this.arduinoService.isSerialOpen();
                const response: ApiResponse<boolean> = { success: true, data: isOpen };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        // Update baud rate
        this.app.post('/api/serial/baudrate', async (req: Request, res: Response) => {
            try {
                const { baudRate }: UpdateBaudRateRequest = req.body;
                await this.arduinoService.updateBaudRate(baudRate);
                const response: ApiResponse = { success: true };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        this.app.get('/api/devices', async (_req: Request, res: Response) => {
            try {
                const devices = await this.deviceServer.getLoadedDevices();
                const response: ApiResponse = { success: true, data: devices };
                res.json(response);
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                res.status(500).json(response);
            }
        });

        this.app.get('/api/device/:fqbn', async (req: Request, res: Response) => {
            try {
                const { fqbn } = req.params;
                if (!fqbn) {
                    const response: ApiResponse = { success: false, error: 'FQBN parameter is required' };
                    res.status(400).json(response);
                    return;
                }
                if (typeof fqbn === 'string') {
                    const device = await this.deviceServer.getDeviceByFQBN(fqbn);
                    if (device) {
                        const response: ApiResponse = { success: true, data: device };
                        res.json(response);
                    } else {
                        const response: ApiResponse = { success: false, error: 'Device not found' };
                        res.status(404).json(response);
                    }
                } else {
                    const devices = await Promise.all(fqbn.map((id: string) => this.deviceServer.getDeviceByFQBN(id)));
                    if (devices.every(device => device !== null)) {
                        const response: ApiResponse = { success: true, data: devices };
                        res.json(response);
                    } else {
                        const response: ApiResponse = {
                            success: false,
                            error: `Devices not found for FQBNs: ${fqbn.filter((_id: string, index: number) => devices[index] === null).join(', ')}`
                        };
                        res.status(404).json(response);
                    }
                }
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error'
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
                console.log(`Backend HTTP server running on port ${this.port}`);

                if (!this.server) {
                    throw new Error('Failed to start server');
                }
                // Set up WebSocket server
                this.wss = new WebSocketServer({ server: this.server });

                this.wss.on('connection', (ws: WebSocket) => {
                    console.log('WebSocket client connected');
                    this.clients.add(ws);

                    ws.on('close', () => {
                        console.log('WebSocket client disconnected');
                        this.clients.delete(ws);
                    });

                    ws.on('error', error => {
                        console.error('WebSocket error:', error);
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
            console.log('Stopping HTTP backend server...');

            // Cleanup Arduino service (stop daemon)
            this.arduinoService.cleanup().catch(err => {
                console.error('Error cleaning up Arduino service:', err);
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
