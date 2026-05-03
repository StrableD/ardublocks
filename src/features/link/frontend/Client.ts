import { ApiMap, ApiRoute } from '../types';
import { Transport } from './transport';

export abstract class Client<API extends ApiMap> {
    constructor(private api: API, protected transport: Transport) {}

    protected call<RouteKey extends keyof ApiMap['routes'], Route extends API['routes'][RouteKey]>(
        route: RouteKey,
        req?: Route extends ApiRoute<infer Req, any> ? Req : never
    ): Promise<Route extends ApiRoute<any, infer Res> ? Res : never> {
        return this.transport.request({
            prefix: this.api.prefix,
            route,
            method: this.api.routes[route].method,
            body: req
        });
    }
}
