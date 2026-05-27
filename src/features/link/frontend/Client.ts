import { ApiMap, ApiRoute } from '../types';
import { Transport } from './transport';

//TODO: Add a runtime for every client that becomes the main/only entrypoint for the frontend. Every runtime has its own client to communicate with its server

export abstract class Client<API extends ApiMap> {
    constructor(private api: API, protected transport: Transport) {}

    protected call<RouteKey extends keyof ApiMap['routes'], Route extends API['routes'][RouteKey]>(
        route: RouteKey,
        req?: Route extends ApiRoute<infer Req, unknown> ? Req : never
    ): Promise<Route extends ApiRoute<unknown, infer Res> ? Res : never> {
        return this.transport.request({
            prefix: this.api.prefix,
            route,
            method: this.api.routes[route].method,
            body: req
        });
    }
}
