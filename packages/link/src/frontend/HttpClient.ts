import { type MessageEvent, WebSocket } from 'ws';
import { type ApiMap, type ApiRoute, Method } from '../types';
import type { Transport } from './Transport';

/**
 * Implements the `HttpTransport` class that provides a transport mechanism for making HTTP requests to a backend API and handling WebSocket events.
 * The `HttpTransport` class implements the {@link Transport} interface and provides methods for making API requests using the Fetch API and handling real-time events through {@link WebSocket|WebSockets}.
 * The {@link HttpClient} class extends the `HttpTransport` class and serves as a concrete implementation of the transport mechanism for frontend applications.
 */
class HttpTransport implements Transport {
    private baseUrl: string;
    private wsClient: WebSocket | null = null;

    /**
     * Creates an instance of `HttpTransport` with the specified base URL for the backend API.
     * @param baseUrl - The base URL of the backend API (default: 'http://localhost:3001/api').
     */
    constructor(baseUrl: string = 'http://localhost:3001/api') {
        this.baseUrl = baseUrl;
    }

    handleEmits(type: string, onData: (data: string) => void): void {
        if (typeof WebSocket === 'undefined') {
            throw new Error('WebSocket is not available in this environment');
        }

        if (!this.wsClient) {
            this.wsClient = new WebSocket(`${this.baseUrl.replace(/^http/, 'ws')}/ws`);
        }

        this.wsClient.addEventListener('message', (event: MessageEvent) => {
            try {
                const payload = JSON.parse(event.data.toString()) as { type?: string; data?: unknown };
                if (payload.type === type && typeof payload.data === 'string') {
                    onData(payload.data);
                }
            } catch {
                // Ignore malformed websocket payloads from backend.
            }
        });
    }

    async request<API extends ApiMap, RouteKey extends keyof ApiMap['routes']>(req: {
        prefix: API['prefix'];
        route: RouteKey;
        method: API['routes'][RouteKey]['method'];
        body?: API['routes'][RouteKey]['req'];
    }): Promise<API['routes'][RouteKey]['res'] extends ApiRoute<unknown, infer Res> ? Res : never> {
        let response: Response;
        if (req.method === Method.GET) {
            const params = req.body
                ? '?' +
                  Object.entries(req.body)
                      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
                      .join('&')
                : '';
            response = await fetch(`${this.baseUrl}/${req.prefix}/${req.route}${params}`, {
                method: req.method
            });
        } else {
            response = await fetch(`${this.baseUrl}/${req.prefix}/${req.route}`, {
                method: req.method,
                headers: {
                    'Content-Type': 'application/json'
                },
                body: req.body ? JSON.stringify(req.body) : undefined
            });
        }
        if (!response.ok) {
            throw new Error(`HTTP request failed with status ${response.status}`);
        }

        if (response.status === 204 || response.status === 205) {
            return undefined as API['routes'][RouteKey]['res'] extends ApiRoute<unknown, infer Res> ? Res : never;
        }

        try {
            return await response.json();
        } catch {
            return undefined as API['routes'][RouteKey]['res'] extends ApiRoute<unknown, infer Res> ? Res : never;
        }
    }
}

/**
 * The `HttpClient` class extends the {@link HttpTransport} class and serves as a concrete implementation of the transport mechanism for frontend applications.
 * It can be used directly in frontend code to make API requests to the backend and handle real-time events through {@link WebSocket|WebSockets}
 * @see {@link HttpTransport} for the underlying implementation of the HTTP request and {@link WebSocket} handling logic.
 */
export class HttpClient extends HttpTransport implements Transport {}
