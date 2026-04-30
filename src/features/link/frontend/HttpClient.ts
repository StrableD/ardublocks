import { ApiResponse } from '@/contracts/types/electron';
import { Route } from '../types';
import { Transport } from './transport';

class HttpTransport implements Transport {
    private baseUrl: string;

    constructor(baseUrl: string = 'http://localhost:3000/api') {
        this.baseUrl = baseUrl;
    }

    async request<Req, Res>(feature: string, route: Route, payload?: Req): Promise<ApiResponse<Res>> {
        const response = await fetch(`${this.baseUrl}/${feature}/${route.name}` + (route.arguments?.join('/') ?? ''), {
            method: route.method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: payload && !route.arguments ? JSON.stringify(payload) : undefined
        });

        if (!response.ok) {
            throw new Error(`HTTP request failed with status ${response.status}`);
        }

        const apiResponse: ApiResponse<Res> = await response.json();
        if (apiResponse.error) throw new Error(apiResponse.error);
        return apiResponse;
    }
}
export class HttpClient extends HttpTransport implements Transport {
    constructor(baseUrl?: string) {
        super(baseUrl);
    }
}
