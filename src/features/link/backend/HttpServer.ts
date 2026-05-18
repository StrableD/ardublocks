import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import { Server as HTTPServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { logger } from '@/features/logging/logger';
import { Handler } from './handler';
import { ApiMap } from '../types';

class HttpHandler implements Handler {
    private baseUrl: string;
    private routeBase: string;
    private app: Express;
    private server: HTTPServer;
    private readonly wsServer: WebSocketServer;
    private wsClients: Set<WebSocket> = new Set();

    constructor(baseUrl: string = 'http://localhost:3000/api') {
        this.baseUrl = baseUrl;
        this.routeBase = new URL(baseUrl).pathname.replace(/\/$/, '');
        this.app = express();
        this.setupMiddleware();
        const port = new URL(baseUrl).port || '3000';
        this.server = this.app.listen(port);
        this.wsServer = new WebSocketServer({ server: this.server });
        this.wsServer.on('connection', (ws) => {
            this.wsClients.add(ws);
            ws.on('close', () => {
                this.wsClients.delete(ws);
            });
        });
    }

    private setupMiddleware() {
        this.app.use(cors());
        this.app.use(express.json());
    }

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
                this.app.get(`${this.routeBase}/${req.prefix}/${req.route}`, async (req: Request, res: Response) => {
                    try {
                        const result = await handler(req.body);
                        res.json(result);
                    } catch (error) {
                        logger.error('Error handling GET request', { error });
                        res.status(500).json(error instanceof Error ? error.message : 'Unknown error');
                    }
                });
                break;
            case 'POST':
                this.app.post(`${this.routeBase}/${req.prefix}/${req.route}`, async (req: Request, res: Response) => {
                    try {
                        const result = await handler(req.body);
                        res.json(result);
                    } catch (error) {
                        logger.error('Error handling POST request', { error });
                        res.status(500).json(error instanceof Error ? error.message : 'Unknown error');
                    }
                });
                break;
            default:
                logger.warn('Unsupported HTTP method', { method: req.method });
                break;
        }
    }

    async emit(type: string, data: string): Promise<void> {
        for (const client of this.wsClients) {
            if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify({ type, data }));
            }
        }
    }

    async stop() {
        return new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('Failed to stop HTTP server within timeout'));
            }, 5000);
            if (this.server) {
                this.server.close(() => {
                    clearTimeout(timeout);
                    resolve();
                });
            } else {
                clearTimeout(timeout);
                resolve();
            }
        });
    }
}

export class HttpServer extends HttpHandler implements Handler {
    constructor(baseUrl?: string) {
        super(baseUrl);
    }
}
