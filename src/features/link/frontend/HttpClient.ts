import { ApiMap, ApiRoute, Method } from '../types';
import { Transport } from './transport';

class HttpTransport implements Transport {
    private baseUrl: string;
    private wsClient: WebSocket | null = null;

    constructor(baseUrl: string = 'http://localhost:3001/api') {
        this.baseUrl = baseUrl;
    }

    handleEmits(type: string, onData: (data: string) => void): void {
        if (typeof WebSocket === 'undefined') {
            throw new Error('WebSocket is not available in this environment');
        }

        if (!this.wsClient) {
            this.wsClient = new WebSocket(this.baseUrl.replace(/^http/, 'ws') + '/ws');
        }

        this.wsClient.addEventListener('message', (event: MessageEvent<string>) => {
            try {
                const payload = JSON.parse(event.data) as { type?: string; data?: unknown };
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
        let response;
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
            return response.json();
        } catch {
            return undefined as API['routes'][RouteKey]['res'] extends ApiRoute<unknown, infer Res> ? Res : never;
        }
    }
}
export class HttpClient extends HttpTransport implements Transport {}
