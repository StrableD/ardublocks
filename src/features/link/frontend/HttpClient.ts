import { ApiMap, ApiRoute } from '../types';
import { Transport } from './transport';

class HttpTransport implements Transport {
    private baseUrl: string;

    constructor(baseUrl: string = 'http://localhost:3001/api') {
        this.baseUrl = baseUrl;
    }

    async request<API extends ApiMap, RouteKey extends keyof ApiMap['routes']>(req: {
        prefix: API['prefix'];
        route: RouteKey;
        method: API['routes'][RouteKey]['method'];
        body?: API['routes'][RouteKey]['req'];
    }): Promise<API['routes'][RouteKey]['res'] extends ApiRoute<any, infer Res> ? Res : never> {
        const response = await fetch(`${this.baseUrl}/${req.prefix}/${req.route}`, {
            method: req.method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: req.body ? JSON.stringify(req.body) : undefined
        });

        if (!response.ok) {
            throw new Error(`HTTP request failed with status ${response.status}`);
        }

        return await response.json();
    }
}
export class HttpClient extends HttpTransport implements Transport {
    constructor(baseUrl?: string) {
        super(baseUrl);
    }
}
